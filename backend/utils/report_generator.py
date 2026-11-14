import io
import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from backend.schemas.response import AnalyzeResponse


def generate_pdf_report(result: AnalyzeResponse) -> io.BytesIO:
    """
    Generates a clean, professional medical research analysis report PDF.
    Contains ONLY real values and mandatory disclaimers.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#0f172a")
    )
    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#64748b")
    )
    section_title = ParagraphStyle(
        "SectionTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=10,
        spaceAfter=4
    )
    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155")
    )
    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#b45309")
    )
    status_style = ParagraphStyle(
        "StatusAlert",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#0e7490") if result.detection_count > 0 else colors.HexColor("#475569")
    )

    story = []

    # Title & Metadata
    story.append(Paragraph("Bone Fracture Detection Analysis Report", title_style))
    story.append(Paragraph("Computer Vision Phase 1 — Academic Research Prototype (FracAtlas)", subtitle_style))
    story.append(Paragraph(f"Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')}", subtitle_style))
    story.append(Spacer(1, 10))

    # Disclaimer Box
    disclaimer_table = Table(
        [[Paragraph(f"<b>CRITICAL DISCLAIMER:</b> {result.disclaimer}", disclaimer_style)]],
        colWidths=[532]
    )
    disclaimer_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fef3c7")),
        ("BORDER", (0, 0), (-1, -1), 1, colors.HexColor("#f59e0b")),
        ("PADDING", (0, 0), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE")
    ]))
    story.append(disclaimer_table)
    story.append(Spacer(1, 12))

    # Finding Alert Banner
    finding_text = f"<b>Finding:</b> {result.status}"
    note_text = f"<font size=8.5 color='#475569'>{result.status_note}</font>"
    status_table = Table(
        [[Paragraph(finding_text, status_style)], [Paragraph(note_text, body_style)]],
        colWidths=[532]
    )
    status_bg = "#ecfeff" if result.detection_count > 0 else "#f1f5f9"
    status_border = "#06b6d4" if result.detection_count > 0 else "#94a3b8"
    status_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(status_bg)),
        ("BOX", (0, 0), (-1, -1), 1, colors.HexColor(status_border)),
        ("PADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 1), (-1, 1), 0),
    ]))
    story.append(status_table)
    story.append(Spacer(1, 14))

    # Summary Grid
    story.append(Paragraph("1. Image & Inference Parameters", section_title))
    params_data = [
        [
            Paragraph("<b>Filename:</b>", body_style),
            Paragraph(str(result.image_info.filename), body_style),
            Paragraph("<b>Target Region:</b>", body_style),
            Paragraph(str(result.region), body_style)
        ],
        [
            Paragraph("<b>Resolution:</b>", body_style),
            Paragraph(f"{result.image_info.width} x {result.image_info.height} px", body_style),
            Paragraph("<b>File Size:</b>", body_style),
            Paragraph(f"{result.image_info.size_bytes / 1024:.1f} KB", body_style)
        ],
        [
            Paragraph("<b>Operating Conf:</b>", body_style),
            Paragraph(f"{result.confidence_threshold:.2f}", body_style),
            Paragraph("<b>NMS IoU:</b>", body_style),
            Paragraph(f"{result.iou_threshold:.2f}", body_style)
        ],
        [
            Paragraph("<b>Inference Time:</b>", body_style),
            Paragraph(f"{result.inference_time:.3f} s", body_style),
            Paragraph("<b>Detections:</b>", body_style),
            Paragraph(str(result.detection_count), body_style)
        ]
    ]
    if result.detection_count > 0:
        params_data.append([
            Paragraph("<b>Max Confidence:</b>", body_style),
            Paragraph(f"{result.highest_confidence * 100:.1f}%" if result.highest_confidence else "N/A", body_style),
            Paragraph("<b>Avg Confidence:</b>", body_style),
            Paragraph(f"{result.average_confidence * 100:.1f}%" if result.average_confidence else "N/A", body_style)
        ])

    param_table = Table(params_data, colWidths=[110, 156, 110, 156])
    param_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(param_table)
    story.append(Spacer(1, 14))

    # Detections Table
    story.append(Paragraph("2. Detected Candidate Regions", section_title))
    if result.detection_count == 0:
        empty_msg = Paragraph("<i>No bounding boxes identified above the operating threshold.</i>", body_style)
        story.append(empty_msg)
    else:
        det_headers = [
            Paragraph("<b>#</b>", body_style),
            Paragraph("<b>Class</b>", body_style),
            Paragraph("<b>Confidence</b>", body_style),
            Paragraph("<b>Bounding Box (x1, y1, x2, y2) [px]</b>", body_style)
        ]
        det_rows = [det_headers]
        for d in result.detections:
            box_str = f"[{d.box_int[0]}, {d.box_int[1]}, {d.box_int[2]}, {d.box_int[3]}]"
            det_rows.append([
                Paragraph(str(d.box_id), body_style),
                Paragraph(d.class_name, body_style),
                Paragraph(f"{d.confidence * 100:.2f}%", body_style),
                Paragraph(box_str, body_style)
            ])
        det_table = Table(det_rows, colWidths=[35, 80, 85, 332])
        det_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e2e8f0")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(det_table)

    story.append(Spacer(1, 14))

    # Notes & Methodology Section
    story.append(Paragraph("3. Technical Methodology & Constraints", section_title))
    method_text = (
        "This system employs an Ultralytics YOLOv8s architecture trained strictly on the FracAtlas dataset "
        "at 640 px input resolution. Detection is performed directly on the original orientation-corrected radiograph. "
        "Post-processing views (CLAHE, edge detection, denoising) are computed for diagnostic exploration and do not alter inference. "
        "Small fractures or fractures obscured by hardware/multiscan artifacts have lower sensitivity."
    )
    story.append(Paragraph(method_text, body_style))

    doc.build(story)
    buffer.seek(0)
    return buffer

