import cv2
import numpy as np
from backend.utils.image_utils import (
    load_image_with_exif,
    numpy_to_base64_data_url,
    validate_image_sanity
)


class ImageProcessingService:
    @staticmethod
    def process_single_operation(image_bytes: bytes, operation: str) -> str:
        """
        Processes an image with a specific computer vision operation.
        Operations: grayscale, clahe, denoise, canny.
        """
        bgr, _ = load_image_with_exif(image_bytes)
        is_valid, error_msg = validate_image_sanity(bgr)
        if not is_valid:
            raise ValueError(error_msg)

        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        op = operation.lower().strip()

        if op == "grayscale":
            return numpy_to_base64_data_url(gray, "png")
        elif op == "clahe":
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            clahe_img = clahe.apply(gray)
            return numpy_to_base64_data_url(clahe_img, "png")
        elif op == "denoise":
            denoised = cv2.medianBlur(gray, 3)
            return numpy_to_base64_data_url(denoised, "png")
        elif op == "canny":
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            clahe_img = clahe.apply(gray)
            denoised_clahe = cv2.medianBlur(clahe_img, 3)
            edges = cv2.Canny(denoised_clahe, 50, 150)
            return numpy_to_base64_data_url(edges, "png")
        elif op == "original":
            return numpy_to_base64_data_url(bgr, "png")
        else:
            raise ValueError(f"Unsupported operation '{operation}'. Supported: grayscale, clahe, denoise, canny, original.")

