import base64
import io
import cv2
import numpy as np
from PIL import Image, ImageOps
from typing import Tuple, Optional


def load_image_with_exif(image_bytes: bytes) -> Tuple[np.ndarray, Image.Image]:
    """
    Loads image from raw bytes, applies EXIF orientation if present,
    and returns (bgr_numpy, pil_rgb).
    """
    pil_img = Image.open(io.BytesIO(image_bytes))
    # Correct orientation based on EXIF tag if available
    try:
        pil_img = ImageOps.exif_transpose(pil_img)
    except Exception:
        pass

    # Ensure RGB
    pil_rgb = pil_img.convert("RGB")
    rgb_arr = np.array(pil_rgb)
    bgr_arr = cv2.cvtColor(rgb_arr, cv2.COLOR_RGB2BGR)
    return bgr_arr, pil_rgb


def validate_image_sanity(bgr: np.ndarray) -> Tuple[bool, Optional[str]]:
    """
    Input sanity check:
    - Min dimension >= 200 px on shorter side
    - Reject color photos (mean HSV saturation > 25)
    State clearly that this is a rough heuristic, not an X-ray classifier.
    """
    h, w = bgr.shape[:2]
    if min(h, w) < 200:
        return False, (
            f"Image resolution too low ({w}x{h} px). A minimum of 200 px on the shorter side is required "
            "to ensure reliable feature resolution. Please upload a higher resolution X-ray."
        )

    # Compute HSV saturation
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    mean_sat = float(np.mean(hsv[:, :, 1]))
    if mean_sat > 25.0:
        return False, (
            f"Image appears to be a color photograph (mean color saturation: {mean_sat:.1f} > threshold 25.0). "
            "Please upload a bone X-ray radiograph (Grayscale / monochrome scan). "
            "Note: This is a rough heuristic, not an X-ray classifier."
        )

    return True, None


def numpy_to_base64_data_url(img: np.ndarray, format: str = "png") -> str:
    """
    Encodes BGR or single-channel OpenCV image to a base64 data URL.
    """
    if len(img.shape) == 2:
        # Grayscale -> 3 channel for uniform browser rendering
        img_to_encode = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    else:
        img_to_encode = img

    ext = f".{format.lower()}"
    encode_params = []
    if format.lower() == "png":
        encode_params = [cv2.IMWRITE_PNG_COMPRESSION, 4]
    elif format.lower() in ("jpg", "jpeg"):
        encode_params = [cv2.IMWRITE_JPEG_QUALITY, 92]

    success, buffer = cv2.imencode(ext, img_to_encode, encode_params)
    if not success:
        raise ValueError("Failed to encode image to base64")

    b64_str = base64.b64encode(buffer).decode("utf-8")
    mime = "image/png" if format.lower() == "png" else "image/jpeg"
    return f"data:{mime};base64,{b64_str}"


def generate_cv_views(bgr: np.ndarray) -> dict:
    """
    Generates computer vision processing views:
    - Original (BGR)
    - Grayscale
    - CLAHE (clipLimit 2.0, tileGridSize=(8, 8))
    - Noise reduction (Median blur 3x3)
    - Canny edges (on the denoised CLAHE image)
    """
    # 1. Grayscale
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # 2. CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe_op = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    clahe_img = clahe_op.apply(gray)

    # 3. Noise reduction (Median 3x3)
    denoised_img = cv2.medianBlur(gray, 3)

    # 4. Canny edges on denoised CLAHE
    denoised_clahe = cv2.medianBlur(clahe_img, 3)
    canny_img = cv2.Canny(denoised_clahe, 50, 150)

    return {
        "original": numpy_to_base64_data_url(bgr, "png"),
        "grayscale": numpy_to_base64_data_url(gray, "png"),
        "clahe": numpy_to_base64_data_url(clahe_img, "png"),
        "denoised": numpy_to_base64_data_url(denoised_img, "png"),
        "canny": numpy_to_base64_data_url(canny_img, "png")
    }


def draw_detection_annotations(bgr: np.ndarray, detections: list) -> np.ndarray:
    """
    Draws professional bounding boxes and labels on a copy of the original image.
    Never mutates original image.
    """
    annotated = bgr.copy()
    h, w = annotated.shape[:2]

    # Calculate scale factor for clean font and box width on large or small images
    scale = max(0.5, min(w, h) / 800.0)
    line_thickness = max(2, int(round(2.5 * scale)))
    font_scale = max(0.45, 0.55 * scale)
    font_thickness = max(1, int(round(1.5 * scale)))

    # Medical Cyan / Bright Coral palette: Cyan box [255, 215, 0] in BGR or Bright Amber/Cyan
    box_color = (0, 220, 255)  # Cyan/Gold in BGR (B=0, G=220, R=255) -> Vivid amber-cyan
    text_bg_color = (15, 23, 42)  # Dark navy background for label
    text_color = (255, 255, 255)

    for idx, det in enumerate(detections):
        x1, y1, x2, y2 = det.box_int
        # Clip coordinates
        x1 = max(0, min(x1, w - 1))
        y1 = max(0, min(y1, h - 1))
        x2 = max(0, min(x2, w - 1))
        y2 = max(0, min(y2, h - 1))

        # Main bounding box
        cv2.rectangle(annotated, (x1, y1), (x2, y2), box_color, line_thickness, cv2.LINE_AA)

        # Corner accents for sleek medical UI look
        corner_len = max(8, int(min(x2 - x1, y2 - y1) * 0.15))
        c_thick = line_thickness + 1
        # Top-left
        cv2.line(annotated, (x1, y1), (x1 + corner_len, y1), (255, 255, 255), c_thick, cv2.LINE_AA)
        cv2.line(annotated, (x1, y1), (x1, y1 + corner_len), (255, 255, 255), c_thick, cv2.LINE_AA)
        # Top-right
        cv2.line(annotated, (x2, y1), (x2 - corner_len, y1), (255, 255, 255), c_thick, cv2.LINE_AA)
        cv2.line(annotated, (x2, y1), (x2, y1 + corner_len), (255, 255, 255), c_thick, cv2.LINE_AA)
        # Bottom-left
        cv2.line(annotated, (x1, y2), (x1 + corner_len, y2), (255, 255, 255), c_thick, cv2.LINE_AA)
        cv2.line(annotated, (x1, y2), (x1, y2 - corner_len), (255, 255, 255), c_thick, cv2.LINE_AA)
        # Bottom-right
        cv2.line(annotated, (x2, y2), (x2 - corner_len, y2), (255, 255, 255), c_thick, cv2.LINE_AA)
        cv2.line(annotated, (x2, y2), (x2, y2 - corner_len), (255, 255, 255), c_thick, cv2.LINE_AA)

        # Label text
        label_text = f"#{idx + 1} {det.class_name} {det.confidence * 100:.1f}%"
        (txt_w, txt_h), baseline = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thickness)

        # Label position (above box if room, else inside)
        label_y1 = max(0, y1 - txt_h - 8)
        label_y2 = label_y1 + txt_h + 8
        label_x1 = x1
        label_x2 = min(w, x1 + txt_w + 12)

        # Draw dark badge background
        cv2.rectangle(annotated, (label_x1, label_y1), (label_x2, label_y2), text_bg_color, -1)
        cv2.rectangle(annotated, (label_x1, label_y1), (label_x2, label_y2), box_color, 1)

        # Draw text
        cv2.putText(
            annotated,
            label_text,
            (label_x1 + 6, label_y2 - baseline - 2),
            cv2.FONT_HERSHEY_SIMPLEX,
            font_scale,
            text_color,
            font_thickness,
            cv2.LINE_AA
        )

    return annotated

