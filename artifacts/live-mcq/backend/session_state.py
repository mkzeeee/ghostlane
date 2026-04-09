from threading import Lock

_lock = Lock()

_latest_result = None


def get_latest_result():
    with _lock:
        return _latest_result


def set_latest_result(result: dict):
    with _lock:
        global _latest_result
        _latest_result = result
