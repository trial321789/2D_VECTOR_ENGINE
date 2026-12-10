
import json
import subprocess
from pathlib import Path
from datetime import datetime

# ============================================================
# 2D VECTOR ENGINE - PATCH SYSTEM
# ============================================================

PROJECT = Path(r"C:\Users\MADHAN\Documents\PROJECTS\2D_VECTOR_ENGINE")
ROOT = PROJECT / "PATCH&BKUP"
PATCH_DIR = ROOT / "PATCHES"
LOG_DIR = ROOT / "LOGS"

GIT_REMOTE = "origin"
GIT_BRANCH = "main"

EXCLUDED = {
    ".git", "__pycache__", "node_modules",
    ".venv", "venv", "dist", "build",
    "BACKUPS", "PATCHES", "PATCH&BKUP"
}


def log(status, details):
    LOG_DIR.mkdir(parents=True, exist_ok=True)

    with (LOG_DIR / "PATCH_LOG.txt").open("a", encoding="utf-8") as f:
        f.write(
            f"\n{'=' * 60}\n"
            f"Date: {datetime.now()}\n"
            f"Status: {status}\n"
            f"Details: {details}\n"
        )


def resolve_target(relative_path):
    if not isinstance(relative_path, str) or not relative_path.strip():
        raise ValueError("Invalid target path.")

    relative = Path(relative_path)

    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("Unsafe target path.")

    target = (PROJECT / relative).resolve()

    if not target.is_relative_to(PROJECT):
        raise ValueError("Target outside project.")

    if any(part in EXCLUDED for part in relative.parts):
        raise ValueError("Excluded directory.")

    if not target.is_file():
        raise FileNotFoundError(relative_path)

    return target


def choose_patch():
    PATCH_DIR.mkdir(parents=True, exist_ok=True)

    files = sorted(
        p for p in PATCH_DIR.glob("*.txt") if p.is_file()
    )

    if not files:
        print("No patch files found.")
        return None

    print("\nAVAILABLE PATCH FILES")
    print("-" * 50)

    for i, file in enumerate(files, 1):
        print(f"{i}. {file.name}")

    while True:
        choice = input("\nSelect patch (0 to cancel): ").strip()

        if choice == "0":
            return None

        if choice.isdigit() and 1 <= int(choice) <= len(files):
            return files[int(choice) - 1]

        print("Invalid selection.")


def validate(data):
    contents = {}
    operations = []

    for index, patch in enumerate(data["patches"], 1):
        if not isinstance(patch, dict):
            raise ValueError(f"Operation {index} must be an object.")

        target = resolve_target(patch.get("file"))
        find = patch.get("find")
        replace = patch.get("replace", "")

        if not isinstance(find, str) or not find:
            raise ValueError(f"Operation {index}: invalid find text.")

        if not isinstance(replace, str):
            raise ValueError(f"Operation {index}: invalid replace text.")

        if target not in contents:
            contents[target] = target.read_text(encoding="utf-8")

        count = contents[target].count(find)

        if count != 1:
            raise ValueError(
                f"Operation {index}: expected exactly 1 match, found {count}."
            )

        contents[target] = contents[target].replace(find, replace, 1)

        label = patch.get("label", f"Operation {index}")
        operations.append(label)

        print(f"[VALID] {label}")

    return contents, operations


def apply_patches(contents):
    temporary = {}
    written = []
    original_contents = {}

    try:
        for target, content in contents.items():
            original_contents[target] = target.read_bytes()

            temp = target.with_name(target.name + ".patchtmp")
            temp.write_text(content, encoding="utf-8", newline="")
            temporary[target] = temp

        for target, temp in temporary.items():
            temp.replace(target)
            written.append(target)

        return True

    except Exception as error:
        print(f"\nWRITE ERROR: {error}")
        print("Starting rollback...")

        for target in written:
            try:
                target.write_bytes(original_contents[target])
                print(f"[RESTORED] {target.relative_to(PROJECT)}")
            except Exception as rollback_error:
                print(f"[ROLLBACK FAILED] {target}: {rollback_error}")

        raise

    finally:
        for temp in temporary.values():
            try:
                if temp.exists():
                    temp.unlink()
            except OSError:
                pass


def push_to_github(patch_name):
    """Commit and push the project after a patch has been applied."""

    def run_git(*args):
        return subprocess.run(
            ["git", *args],
            cwd=PROJECT,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )

    print("\nPUSHING CHANGES TO GITHUB")
    print("-" * 60)

    status = run_git("status", "--porcelain")

    if status.returncode != 0:
        print("[GIT] Project is not a git repository. Push skipped.")
        log("PUSH SKIPPED", "Not a git repository")
        return False

    if not status.stdout.strip():
        print("[GIT] No changes to commit. Push skipped.")
        return True

    add = run_git("add", "-A")

    if add.returncode != 0:
        print(f"[GIT] git add failed: {add.stderr.strip()}")
        log("PUSH FAILED", f"git add: {add.stderr.strip()}")
        return False

    commit = run_git("commit", "-m", f"Apply patch: {patch_name}")

    if commit.returncode != 0:
        details = (commit.stderr or commit.stdout).strip()
        print(f"[GIT] git commit failed: {details}")
        log("PUSH FAILED", f"git commit: {details}")
        return False

    first_line = commit.stdout.strip().splitlines()
    print(f"[GIT] Committed: {first_line[0] if first_line else patch_name}")

    push = run_git("push", GIT_REMOTE, GIT_BRANCH)

    if push.returncode != 0:
        details = (push.stderr or push.stdout).strip()
        print(f"[GIT] git push failed: {details}")
        print("[GIT] Check your GitHub credentials, then push manually.")
        log("PUSH FAILED", f"git push: {details}")
        return False

    print(f"[GIT] Pushed to {GIT_REMOTE}/{GIT_BRANCH}.")
    log("PUSHED", f"{patch_name} -> {GIT_REMOTE}/{GIT_BRANCH}")
    return True


def main():
    print("=" * 60)
    print("2D VECTOR ENGINE - PATCH SYSTEM")
    print("=" * 60)

    patch_file = choose_patch()

    if patch_file is None:
        print("\nPatch cancelled.")
        return

    try:
        data = json.loads(patch_file.read_text(encoding="utf-8"))

        if not isinstance(data, dict):
            raise ValueError("Patch must be a JSON object.")

        if not isinstance(data.get("patches"), list) or not data["patches"]:
            raise ValueError("Missing or empty patches list.")

        print(f"\nPatch name: {data.get('patch_name', patch_file.name)}")
        print(f"Operations: {len(data['patches'])}")

        print("\nVALIDATING PATCH OPERATIONS")
        print("-" * 60)

        contents, operations = validate(data)

        print("\n" + "=" * 60)
        print("PATCH VALIDATION SUCCESSFUL")
        print(f"Files affected: {len(contents)}")
        print(f"Operations: {len(operations)}")
        print("=" * 60)

        if input("\nType YES to apply: ").strip() != "YES":
            print("Patch cancelled. No files modified.")
            log("CANCELLED", patch_file.name)
            return

        apply_patches(contents)

        print("\nPATCH APPLIED SUCCESSFULLY.")
        log("SUCCESS", patch_file.name)

        push_to_github(data.get("patch_name", patch_file.name))

    except Exception as error:
        print(f"\nPATCH FAILED: {error}")
        log("FAILED", str(error))


if __name__ == "__main__":
    main()
