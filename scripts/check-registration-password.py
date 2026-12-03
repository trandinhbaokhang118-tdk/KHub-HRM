import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app.schemas import AccountRegister, OwnerRegister
from pydantic import ValidationError
for model, extra in [(AccountRegister, {"invitation": "a" * 32}), (OwnerRegister, {})]:
    for value, valid in [("Abcd123!", True), ("abcdefgh", False), ("1234567!", False), ("Abcd1234", False), ("Abc12!", False), ("Abcd123 ", False), ("Mậtkh12!", True)]:
        try:
            model(login="test@example.com", password=value, **extra)
            assert valid
        except ValidationError:
            assert not valid
print("Registration schema: 14 boundary/composition cases passed")
