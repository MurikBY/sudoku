import importlib
import sys
from pathlib import Path
from types import ModuleType

DEPLOY_DIR = Path(__file__).resolve().parents[2] / "deploy"


# The deploy scripts are plain files, not a package: a test imports one by name from deploy/.
def load_deploy_script(name: str) -> ModuleType:
    if str(DEPLOY_DIR) not in sys.path:
        sys.path.insert(0, str(DEPLOY_DIR))
    return importlib.import_module(name)
