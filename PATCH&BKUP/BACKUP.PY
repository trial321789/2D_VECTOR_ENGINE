
from pathlib import Path
from datetime import datetime

# ============================================================
# 2D VECTOR ENGINE - TEXT BACKUP SYSTEM
# ============================================================

PROJECT = Path(r"C:\Users\MADHAN\Documents\PROJECTS\2D_VECTOR_ENGINE")
BACKUP_DIR = PROJECT / "PATCH&BKUP" / "BACKUPS"

EXCLUDED = {
    ".git", "__pycache__", "node_modules",
    ".venv", "venv", "dist", "build",
    "BACKUPS", "PATCH&BKUP"
}


def create_backup():
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_file = BACKUP_DIR / f"PROJECT_BACKUP_{timestamp}.txt"

    files = []

    for path in PROJECT.rglob("*"):
        if not path.is_file():
            continue

        relative = path.relative_to(PROJECT)

        if any(part in EXCLUDED for part in relative.parts):
            continue

        files.append(path)

    with backup_file.open("w", encoding="utf-8", newline="") as output:

        output.write("=" * 75 + "\n")
        output.write("2D VECTOR ENGINE - COMPLETE PROJECT BACKUP\n")
        output.write(f"Backup Date: {datetime.now()}\n")
        output.write(f"Project: {PROJECT}\n")
        output.write(f"Total Files: {len(files)}\n")
        output.write("=" * 75 + "\n\n")

        for index, path in enumerate(sorted(files), 1):

            relative = path.relative_to(PROJECT)

            output.write("\n" + "=" * 75 + "\n")
            output.write(f"FILE {index}: {relative}\n")
            output.write("=" * 75 + "\n\n")

            try:
                content = path.read_text(
                    encoding="utf-8",
                    errors="replace"
                )

                output.write(content)

                if not content.endswith("\n"):
                    output.write("\n")

            except Exception as error:
                output.write(f"[ERROR READING FILE: {error}]\n")

    print("=" * 60)
    print("BACKUP COMPLETED")
    print(f"File: {backup_file}")
    print(f"Total files: {len(files)}")
    print("=" * 60)


if __name__ == "__main__":
    create_backup()
