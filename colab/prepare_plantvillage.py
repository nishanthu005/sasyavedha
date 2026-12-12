"""Prepare a PlantVillage or Kaggle leaf-disease dataset for SasyaVedha's MobileNetV2 trainer.

Maps raw dataset folder names to SasyaVedha's `<Crop>__<Disease>` convention
matching `backend/disease_data.py`, using symlinks (or copies) in an output directory.
"""
from __future__ import annotations

import argparse
import os
import shutil
from pathlib import Path

FOLDER_MAP = {
    # Tomato
    "Tomato_Early_blight": "Tomato__Early Blight",
    "Tomato___Early_blight": "Tomato__Early Blight",
    "Tomato_Late_blight": "Tomato__Late Blight",
    "Tomato___Late_blight": "Tomato__Late Blight",
    "Tomato__Tomato_YellowLeaf__Curl_Virus": "Tomato__Leaf Curl Virus",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "Tomato__Leaf Curl Virus",
    "Tomato_healthy": "Tomato__Healthy",
    "Tomato___healthy": "Tomato__Healthy",
    # Maize / Corn
    "Corn_(maize)___Northern_Leaf_Blight": "Maize__Northern Leaf Blight",
    "Corn_Northern_Leaf_Blight": "Maize__Northern Leaf Blight",
    "Corn_(maize)___healthy": "Maize__Healthy",
    "Corn_healthy": "Maize__Healthy",
    # Rice
    "Rice_Blast": "Rice__Rice Blast",
    "Rice___Blast": "Rice__Rice Blast",
    "Rice_Brown_Spot": "Rice__Brown Spot",
    "Rice___Brown_Spot": "Rice__Brown Spot",
    "Rice_Healthy": "Rice__Healthy",
    "Rice___Healthy": "Rice__Healthy",
    # Wheat
    "Wheat_Yellow_Rust": "Wheat__Yellow Rust",
    "Wheat___Yellow_Rust": "Wheat__Yellow Rust",
    "Wheat_Powdery_Mildew": "Wheat__Powdery Mildew",
    "Wheat___Powdery_Mildew": "Wheat__Powdery Mildew",
    "Wheat_Healthy": "Wheat__Healthy",
    "Wheat___Healthy": "Wheat__Healthy",
    # Cotton
    "Cotton_Bollworm": "Cotton__Bollworm Infestation",
    "Cotton_Healthy": "Cotton__Healthy",
}


def prepare_dataset(source_dir: Path, output_dir: Path, copy_files: bool = False) -> dict[str, int]:
    """Organize raw class directories into `<Crop>__<Disease>` folders."""
    output_dir.mkdir(parents=True, exist_ok=True)
    counts: dict[str, int] = {}

    for folder in sorted(p for p in source_dir.iterdir() if p.is_dir()):
        target_name = FOLDER_MAP.get(folder.name)
        if not target_name and "__" in folder.name:
            target_name = folder.name
        if not target_name:
            continue

        dest = output_dir / target_name
        dest.mkdir(parents=True, exist_ok=True)
        for img in folder.iterdir():
            if not img.is_file():
                continue
            target_file = dest / img.name
            if target_file.exists():
                continue
            if copy_files:
                shutil.copy2(img, target_file)
            else:
                os.symlink(img.resolve(), target_file)
            counts[target_name] = counts.get(target_name, 0) + 1

    return counts


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare dataset folders for SasyaVedha CNN training.")
    parser.add_argument("source", type=Path, help="Path to raw extracted dataset directory")
    parser.add_argument("output", type=Path, help="Path to formatted output directory")
    parser.add_argument("--copy", action="store_true", help="Copy images instead of creating symlinks")
    args = parser.parse_args()

    counts = prepare_dataset(args.source, args.output, copy_files=args.copy)
    if not counts:
        raise SystemExit(
            "No matching class folders found. Ensure folders use PlantVillage names or `<Crop>__<Disease>`."
        )
    print(f"Prepared {len(counts)} SasyaVedha classes in {args.output}:")
    for cls, n in sorted(counts.items()):
        print(f"  - {cls}: {n} images")


if __name__ == "__main__":
    main()
