import logging

import pytest


# Alembic's fileConfig disables loggers created before the migration runs.
def capture_logger(
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
    logger_name: str,
    level: int,
) -> None:
    monkeypatch.setattr(logging.getLogger(logger_name), "disabled", False)
    caplog.set_level(level, logger=logger_name)
