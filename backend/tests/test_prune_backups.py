from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from tests.deploy_scripts import load_deploy_script

_PRUNE = load_deploy_script("prune_backups")
NOW = datetime(2026, 11, 13, 20, 0, tzinfo=UTC)
# \d matches these digits too; backup-db.sh writes ASCII ones only.
_ARABIC_INDIC_DIGITS = str.maketrans({str(digit): chr(0x0660 + digit) for digit in range(10)})


def _stamp(moment: datetime) -> str:
    return moment.strftime("%Y%m%dT%H%M%SZ")


def _write_dump(backup_dir: Path, moment: datetime) -> None:
    (backup_dir / f"sudoku-{_stamp(moment)}.dump").write_bytes(b"dump")


def test_recent_dumps_are_all_kept() -> None:
    recent = [NOW - timedelta(hours=hours) for hours in (1, 2, 30, 6 * 24)]

    assert _PRUNE.stamps_to_keep(recent, NOW) == set(recent)


def test_older_dumps_thin_out_to_weeks_then_months() -> None:
    daily = [NOW - timedelta(days=days) for days in range(0, 400)]

    keep = _PRUNE.stamps_to_keep(daily, NOW)

    older = sorted(stamp for stamp in keep if NOW - stamp > timedelta(days=7))
    months = {(stamp.year, stamp.month) for stamp in older}
    assert len(keep) <= 7 + 1 + _PRUNE.KEEP_WEEKS + _PRUNE.KEEP_MONTHS
    assert len(months) >= _PRUNE.KEEP_MONTHS - 1
    assert min(older) > NOW - timedelta(days=31 * _PRUNE.KEEP_MONTHS)


def test_newest_dump_is_kept_even_when_it_is_old() -> None:
    old = [NOW - timedelta(days=days) for days in (400, 500)]

    assert max(old) in _PRUNE.stamps_to_keep(old, NOW)


def test_prune_removes_old_dumps_and_nothing_else(tmp_path: Path) -> None:
    for days in range(0, 120):
        _write_dump(tmp_path, NOW - timedelta(days=days))
    # The last two are old enough to be pruned if prune took them for dumps.
    stamp = _stamp(NOW - timedelta(days=50, hours=1))
    not_dumps = [
        "sudoku-manual-copy.dump",
        "cron.log",
        f"sudoku-{stamp}.dump\n",
        f"sudoku-{stamp.translate(_ARABIC_INDIC_DIGITS)}.dump",
    ]
    for name in not_dumps:
        (tmp_path / name).write_bytes(b"not a dump")

    removed, kept = _PRUNE.prune(tmp_path, NOW)

    dumps = sorted(path.name for path in tmp_path.glob("sudoku-2*.dump"))
    assert kept == len(dumps)
    assert len(removed) == 120 - kept
    assert [name for name in not_dumps if not (tmp_path / name).exists()] == []
    assert f"sudoku-{_stamp(NOW)}.dump" in dumps


@pytest.mark.parametrize("argv", [["prune_backups.py"], ["prune_backups.py", "a", "b"]])
def test_main_requires_one_directory(argv: list[str]) -> None:
    assert _PRUNE.main(argv) == 2


def test_main_rejects_a_missing_directory(tmp_path: Path) -> None:
    assert _PRUNE.main(["prune_backups.py", str(tmp_path / "missing")]) == 1
