import importlib.util
from pathlib import Path
from types import ModuleType

VERSIONS_DIR = Path(__file__).resolve().parents[1] / "alembic" / "versions"


# A migration file name starts with a digit, so a test loads it from its path, not by import.
def load_migration(filename: str) -> ModuleType:
    path = VERSIONS_DIR / filename
    spec = importlib.util.spec_from_file_location(f"migration_{path.stem}", path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load migration: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
