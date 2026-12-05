"""Install the local Tesseract language files used by ocr_refine.mjs."""
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

MODEL_REVISION = "87416418657359cb625c412a48b6e1d6d41c29bd"
MODEL_SOURCE = f"https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/{MODEL_REVISION}"
MODELS = {
    "ind.traineddata": "69786901da87ab8766c1ea7fbb10b28f2110c14da3f6c8f2735df131fba95d88",
    "eng.traineddata": "7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2",
}


def install_models(directory):
    for name, checksum in MODELS.items():
        destination = directory / name
        if destination.is_file() and destination.stat().st_size > 0:
            print(f"Model Tesseract tersedia: {name}", flush=True)
            continue
        print(f"Mengunduh model Tesseract resmi: {name}", flush=True)
        with urlopen(f"{MODEL_SOURCE}/{name}", timeout=45) as response:
            data = response.read(5 * 1024 * 1024)
        if sha256(data).hexdigest() != checksum:
            raise ValueError(f"Isi model {name} tidak sesuai dengan versi yang diuji.")
        with NamedTemporaryFile(dir=directory, delete=False) as temporary:
            path = Path(temporary.name)
            try:
                temporary.write(data)
                temporary.close()
                path.replace(destination)
            finally:
                path.unlink(missing_ok=True)


if __name__ == "__main__":
    try:
        install_models(Path(__file__).resolve().parent)
    except (OSError, ValueError) as error:
        raise SystemExit(f"Pemasangan model Tesseract gagal: {error}") from error
