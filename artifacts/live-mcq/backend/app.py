import os
import tempfile
import traceback
from pathlib import Path

from flask import Flask, Blueprint, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO

import session_state
from solver import answer_mcq_from_image

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SESSION_SECRET", "dev-secret-key")

CORS(app, resources={"/*": {"origins": "*"}})

# Socket.IO path must include the /flask prefix since the proxy doesn't strip it
socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="gevent",
    path="/flask/socket.io",
    logger=False,
    engineio_logger=False,
)

api = Blueprint("api", __name__, url_prefix="/flask/api")


@api.route("/healthz", methods=["GET"])
def healthz():
    return jsonify({"status": "ok"})


@api.route("/latest-answer", methods=["GET"])
def latest_answer():
    result = session_state.get_latest_result()
    if result is None:
        return jsonify({"result": None})
    return jsonify({"result": result})


@api.route("/process-frame", methods=["POST"])
def process_frame():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    image_file = request.files["image"]

    if image_file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    suffix = Path(image_file.filename).suffix or ".jpg"
    tmp_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            image_file.save(tmp.name)
            tmp_path = tmp.name

        knowledge_source = request.form.get("knowledge_source", "PMBOK Guide").strip() or "PMBOK Guide"
        result = answer_mcq_from_image(tmp_path, knowledge_source=knowledge_source)

        session_state.set_latest_result(result)

        socketio.emit("latest_answer_updated", result, namespace="/")

        return jsonify({"result": result})

    except FileNotFoundError as e:
        return jsonify({"error": str(e)}), 400

    except ValueError as e:
        return jsonify({"error": str(e)}), 422

    except Exception as e:
        traceback.print_exc()
        error_msg = str(e)
        if "quota" in error_msg.lower() or "rate" in error_msg.lower():
            return jsonify({"error": "OpenAI quota or rate limit exceeded. Please try again later."}), 429
        if "api" in error_msg.lower() or "openai" in error_msg.lower():
            return jsonify({"error": f"OpenAI API error: {error_msg}"}), 502
        return jsonify({"error": f"Processing failed: {error_msg}"}), 500

    finally:
        if tmp_path:
            try:
                Path(tmp_path).unlink(missing_ok=True)
            except Exception:
                pass


app.register_blueprint(api)


@socketio.on("connect")
def on_connect():
    latest = session_state.get_latest_result()
    if latest:
        socketio.emit("latest_answer_updated", latest, to=request.sid)


@socketio.on("disconnect")
def on_disconnect():
    pass


if __name__ == "__main__":
    port = int(os.environ.get("FLASK_PORT", 5001))
    socketio.run(app, host="0.0.0.0", port=port, debug=False)
