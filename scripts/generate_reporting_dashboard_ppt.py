from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


OUT_PATH = Path("/workspace/deliverables/Reporting_Dashboard_OKRs_Q2_2026_Nextiva.pptx")

PRIMARY = RGBColor(22, 64, 154)
SECONDARY = RGBColor(13, 148, 136)
ACCENT = RGBColor(245, 158, 11)
TEXT = RGBColor(17, 24, 39)
MUTED = RGBColor(75, 85, 99)
LIGHT = RGBColor(243, 244, 246)
WHITE = RGBColor(255, 255, 255)
SUCCESS = RGBColor(5, 150, 105)
WARN = RGBColor(180, 83, 9)


def add_bg(slide, color=WHITE):
    shape = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()
    slide.shapes._spTree.remove(shape._element)
    slide.shapes._spTree.insert(2, shape._element)


def add_title(slide, title, subtitle=None):
    title_box = slide.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(10.8), Inches(0.8))
    tf = title_box.text_frame
    p = tf.paragraphs[0]
    p.text = title
    p.font.size = Pt(24)
    p.font.bold = True
    p.font.color.rgb = TEXT
    if subtitle:
        sub_box = slide.shapes.add_textbox(Inches(0.62), Inches(1.0), Inches(11.2), Inches(0.45))
        tf = sub_box.text_frame
        p = tf.paragraphs[0]
        p.text = subtitle
        p.font.size = Pt(11)
        p.font.color.rgb = MUTED

    bar = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.RECTANGLE, Inches(0.6), Inches(1.32), Inches(12.1), Inches(0.08)
    )
    bar.fill.solid()
    bar.fill.fore_color.rgb = PRIMARY
    bar.line.fill.background()


def add_footer(slide, text):
    footer = slide.shapes.add_textbox(Inches(0.6), Inches(7.0), Inches(12.1), Inches(0.28))
    tf = footer.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(8)
    p.font.color.rgb = MUTED
    p.alignment = PP_ALIGN.RIGHT


def add_bullets(slide, left, top, width, height, bullets, font_size=18, color=TEXT):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    for idx, bullet in enumerate(bullets):
        if idx == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        if isinstance(bullet, tuple):
            level, text = bullet
        else:
            level, text = 0, bullet
        p.text = text
        p.level = level
        p.font.size = Pt(font_size if level == 0 else font_size - 2)
        p.font.color.rgb = color
        if level == 0:
            p.font.bold = False
        p.space_after = Pt(5)
    return box


def add_card(slide, left, top, width, height, title, bullets, fill_color=LIGHT, title_color=TEXT):
    shape = slide.shapes.add_shape(MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.color.rgb = RGBColor(229, 231, 235)
    shape.line.width = Pt(1)

    title_box = slide.shapes.add_textbox(left + Inches(0.18), top + Inches(0.12), width - Inches(0.3), Inches(0.35))
    tf = title_box.text_frame
    p = tf.paragraphs[0]
    p.text = title
    p.font.size = Pt(15)
    p.font.bold = True
    p.font.color.rgb = title_color

    add_bullets(slide, left + Inches(0.15), top + Inches(0.48), width - Inches(0.3), height - Inches(0.55), bullets, font_size=12)


def add_kpi_band(slide, items):
    left = 0.6
    top = 1.75
    width = 2.95
    gap = 0.12
    for label, value, color in items:
        shape = slide.shapes.add_shape(
            MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE,
            Inches(left),
            Inches(top),
            Inches(width),
            Inches(1.1),
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = LIGHT
        shape.line.color.rgb = color
        shape.line.width = Pt(1.5)

        value_box = slide.shapes.add_textbox(Inches(left + 0.18), Inches(top + 0.18), Inches(width - 0.36), Inches(0.35))
        tf = value_box.text_frame
        p = tf.paragraphs[0]
        p.text = value
        p.font.size = Pt(20)
        p.font.bold = True
        p.font.color.rgb = color

        label_box = slide.shapes.add_textbox(Inches(left + 0.18), Inches(top + 0.58), Inches(width - 0.36), Inches(0.26))
        tf = label_box.text_frame
        p = tf.paragraphs[0]
        p.text = label
        p.font.size = Pt(10)
        p.font.color.rgb = MUTED
        left += width + gap


def add_table(slide, left, top, width, height, headers, rows, header_fill=PRIMARY):
    table = slide.shapes.add_table(len(rows) + 1, len(headers), left, top, width, height).table
    col_width = int(width / len(headers))
    for i in range(len(headers)):
        table.columns[i].width = col_width

    for i, header in enumerate(headers):
        cell = table.cell(0, i)
        cell.text = header
        cell.fill.solid()
        cell.fill.fore_color.rgb = header_fill
        for p in cell.text_frame.paragraphs:
            p.font.bold = True
            p.font.size = Pt(10)
            p.font.color.rgb = WHITE
            p.alignment = PP_ALIGN.CENTER
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE

    for r, row in enumerate(rows, start=1):
        for c, value in enumerate(row):
            cell = table.cell(r, c)
            cell.text = value
            cell.fill.solid()
            cell.fill.fore_color.rgb = WHITE if r % 2 else LIGHT
            for p in cell.text_frame.paragraphs:
                p.font.size = Pt(9)
                p.font.color.rgb = TEXT
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    return table


def add_section_band(slide, text, color=SECONDARY):
    band = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE, Inches(0.6), Inches(1.6), Inches(12.1), Inches(0.42)
    )
    band.fill.solid()
    band.fill.fore_color.rgb = color
    band.line.fill.background()
    tf = band.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = WHITE
    p.alignment = PP_ALIGN.CENTER


def build_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)

    # Slide 1
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    banner = slide.shapes.add_shape(
        MSO_AUTO_SHAPE_TYPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(1.35)
    )
    banner.fill.solid()
    banner.fill.fore_color.rgb = PRIMARY
    banner.line.fill.background()
    box = slide.shapes.add_textbox(Inches(0.7), Inches(0.42), Inches(9.4), Inches(0.55))
    tf = box.text_frame
    p = tf.paragraphs[0]
    p.text = "Reporting & Dashboard OKRs for app.nextiva"
    p.font.size = Pt(28)
    p.font.bold = True
    p.font.color.rgb = WHITE
    sub = slide.shapes.add_textbox(Inches(0.72), Inches(1.7), Inches(8.8), Inches(1.0))
    tf = sub.text_frame
    p = tf.paragraphs[0]
    p.text = "Q2 2026 recommendation deck\nCustomizable dashboards, customizable reports + NLQ, and AI-powered analytics"
    p.font.size = Pt(20)
    p.font.color.rgb = TEXT
    p.space_after = Pt(6)
    p2 = tf.add_paragraph()
    p2.text = "Deep research based on Sprinklr, Five9, Meltwater, and public Nextiva portfolio signals"
    p2.font.size = Pt(12)
    p2.font.color.rgb = MUTED
    add_card(
        slide,
        Inches(8.9),
        Inches(1.75),
        Inches(3.8),
        Inches(3.1),
        "Bottom line",
        [
            "Do not build a full BI platform this quarter.",
            "Build one trusted analytics foundation that powers dashboards, reports, NLQ, and AI insights.",
            "Compete on speed to insight, not feature volume.",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_bullets(
        slide,
        Inches(0.72),
        Inches(2.6),
        Inches(7.7),
        Inches(2.6),
        [
            "Current requirement: app.nextiva needs these experiences introduced in-product.",
            "Market leaders differentiate on self-serve composition, prompt-driven analytics, and AI explanations grounded in data.",
            "Recommended outcome: ship a pragmatic MVP across three layers in one quarter.",
        ],
        font_size=18,
    )
    add_footer(slide, "Prepared for OKR planning | Sources listed in appendix")

    # Slide 2
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Executive summary", "What should be done this quarter and why")
    add_kpi_band(
        slide,
        [
            ("Competitors researched", "3", PRIMARY),
            ("Core product pillars", "3", SECONDARY),
            ("Recommended scope", "MVP", ACCENT),
            ("Architecture principle", "1 semantic layer", SUCCESS),
        ],
    )
    add_bullets(
        slide,
        Inches(0.75),
        Inches(3.0),
        Inches(5.8),
        Inches(2.7),
        [
            "Ship customizable dashboards with templates, drag-and-drop widgets, saved views, and exports.",
            "Ship customizable reports with bounded natural-language querying instead of free-form text-to-SQL.",
            "Ship AI insight cards for anomalies, trend shifts, threshold alerts, and simple forecasts.",
        ],
        font_size=18,
    )
    add_card(
        slide,
        Inches(6.8),
        Inches(2.55),
        Inches(5.8),
        Inches(3.1),
        "Practical reasoning",
        [
            "This matches the fastest-growing buyer expectation without overcommitting to a data science program.",
            "A single semantic layer lowers hallucination risk and lets one build power four experiences.",
            "Trust will come from drill-down to the exact metric slice behind every AI statement.",
        ],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_footer(slide, "Recommendation: self-serve analytics foundation first, deeper AI second")

    # Slide 3
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Market signals from Sprinklr, Five9, and Meltwater", "What leaders in adjacent categories are teaching the market to expect")
    add_card(
        slide,
        Inches(0.65),
        Inches(1.7),
        Inches(4.0),
        Inches(4.8),
        "Sprinklr",
        [
            "Standard dashboards + true custom dashboards",
            "Manual widget composition around business KPIs",
            "AI-powered analytics, 7,500+ pre-built queries, external data ingestion",
            "Key lesson: templates are table stakes; flexibility wins adoption",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(4.72),
        Inches(1.7),
        Inches(4.0),
        Inches(4.8),
        "Five9",
        [
            "Prompt-based custom metrics via Spotlight for AI Insights",
            "Out-of-box dashboards, alerts, and transcript drill-down",
            "140+ pre-built reports and persona-based reporting views",
            "Key lesson: bounded prompt-to-metric is now a differentiator",
        ],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_card(
        slide,
        Inches(8.79),
        Inches(1.7),
        Inches(3.9),
        Inches(4.8),
        "Meltwater",
        [
            "Dashboard-from-prompt workflows and AI-generated summaries",
            "Scheduled dashboard sharing to PDF and PowerPoint",
            "AI assistants for search refinement and insight explanation",
            "Key lesson: analytics is becoming an AI-assisted workflow, not a static destination",
        ],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_footer(slide, "Primary sources: Sprinklr help/product pages, Five9 product/press pages, Meltwater AI/product updates")

    # Slide 4
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Competitive benchmark matrix", "Capabilities most relevant to the requested OKRs")
    add_table(
        slide,
        Inches(0.55),
        Inches(1.75),
        Inches(12.25),
        Inches(4.8),
        ["Capability", "Sprinklr", "Five9", "Meltwater", "Implication for app.nextiva"],
        [
            ["Custom dashboards", "Yes", "Yes", "Yes", "Required on day one"],
            ["Prompt-driven analytics", "Partial", "Strong", "Strong", "Ship bounded NLQ MVP"],
            ["AI summaries / explainers", "Yes", "Yes", "Strong", "Add insight cards, not open-ended chat"],
            ["Scheduled sharing / export", "Yes", "Yes", "Yes", "Needed for stakeholder adoption"],
            ["External data blending", "Strong", "Medium", "Medium", "Plan later; avoid quarter-one overreach"],
            ["Persona / role views", "Implicit", "Explicit", "Implicit", "Use template-first launch"],
        ],
    )
    add_footer(slide, "Interpretation: the market bar is not visualization alone; it is guided analytics workflows")

    # Slide 5
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Current product gap and opportunity", "How to frame the requirement without overclaiming portfolio parity")
    add_section_band(slide, "Assumption: app.nextiva lacks these experiences where users actually work")
    add_bullets(
        slide,
        Inches(0.75),
        Inches(2.25),
        Inches(5.9),
        Inches(3.8),
        [
            "Public Nextiva pages show adjacent analytics vocabulary: custom reports, widgets, call analytics, voice analytics, sentiment, and speech analysis.",
            "That gives us narrative legitimacy and reusable concepts, but it does not solve the in-product gap inside app.nextiva.",
            "The opportunity is to introduce a unified analytics surface instead of scattered reporting experiences.",
        ],
        font_size=17,
    )
    add_card(
        slide,
        Inches(7.0),
        Inches(2.2),
        Inches(5.2),
        Inches(3.9),
        "What leaders will care about",
        [
            "Can managers build and save dashboards without admin help?",
            "Can reports be created and distributed faster than today?",
            "Can AI reduce scanning time without reducing trust?",
            "Can the architecture support future AI expansion without rework?",
        ],
        fill_color=RGBColor(248, 250, 252),
        title_color=TEXT,
    )
    add_footer(slide, "Public Nextiva signals are useful context; the recommendation assumes the app experience still needs to be introduced")

    # Slide 6
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Quarter recommendation: three-layer MVP", "The smallest credible launch that still feels strategic")
    add_card(
        slide,
        Inches(0.7),
        Inches(1.8),
        Inches(3.8),
        Inches(4.6),
        "Layer A\nCustomizable Dashboard",
        [
            "Role-based templates",
            "Widget library",
            "Drag-and-drop layout",
            "Shared and personal views",
            "Snapshot export",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(4.75),
        Inches(1.8),
        Inches(3.8),
        Inches(4.6),
        "Layer B\nReports + NLQ",
        [
            "Dimensions, measures, filters, grouping",
            "Scheduling + CSV/PDF export",
            "Template gallery",
            "Prompt-to-report on a bounded ontology",
            "User confirmation before run",
        ],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_card(
        slide,
        Inches(8.8),
        Inches(1.8),
        Inches(3.8),
        Inches(4.6),
        "Layer C\nAI Analytics",
        [
            "Anomaly and threshold alerts",
            "Trend summaries",
            "Simple forecasts",
            "Plain-language explanations",
            "Drill-down to underlying data",
        ],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_footer(slide, "This is intentionally not a full BI platform; it is a strong, shippable analytics foundation")

    # Slide 7
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Layer A: Customizable Dashboard MVP", "What should be included this quarter")
    add_bullets(
        slide,
        Inches(0.78),
        Inches(1.8),
        Inches(5.8),
        Inches(4.8),
        [
            "Templates: executive, supervisor/manager, agent/team lead",
            "Widgets: KPI scorecards, trend lines, queue tables, leaderboards, insight feed",
            "Filters: date range, channel, team, queue, issue type, sentiment category",
            "Views: save personal view, save team view, role-based permissions",
            "Sharing: export snapshot for leadership updates and recurring business reviews",
        ],
        font_size=17,
    )
    add_card(
        slide,
        Inches(6.9),
        Inches(1.85),
        Inches(5.2),
        Inches(1.8),
        "Why it matters",
        [
            "Templates reduce blank-page friction.",
            "Shared views create faster leadership adoption.",
            "The widget/filter model becomes the foundation for reporting and AI.",
        ],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_card(
        slide,
        Inches(6.9),
        Inches(3.95),
        Inches(5.2),
        Inches(1.9),
        "Do not ship this quarter",
        [
            "Arbitrary cross-object joins",
            "Highly custom visualization grammar",
            "Pixel-perfect design studio",
        ],
        fill_color=RGBColor(254, 242, 242),
        title_color=RGBColor(185, 28, 28),
    )
    add_footer(slide, "Deliver fast value first: composition, filters, saved views, and exports")

    # Slide 8
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Layer B: Customizable Reports + NLQ MVP", "Prompting should create trustworthy reports, not unrestricted warehouse access")
    add_bullets(
        slide,
        Inches(0.75),
        Inches(1.78),
        Inches(6.0),
        Inches(4.9),
        [
            "Report builder supports dimensions, measures, filters, grouping, schedule, and export.",
            "Template gallery covers common use cases: queue performance, CSAT trends, repeat contacts, top/bottom performers.",
            "NLQ is constrained to a semantic layer with approved metrics, dimensions, date grains, and filters.",
            "System shows: 'I interpreted your request as...' before execution.",
            "Users can correct the interpretation and then run the report.",
        ],
        font_size=17,
    )
    add_card(
        slide,
        Inches(7.0),
        Inches(1.85),
        Inches(5.0),
        Inches(2.05),
        "Example prompts",
        [
            "\"Show repeat calls for billing by week\"",
            "\"Compare SLA by queue this month\"",
            "\"Top agents by resolved-first-time rate\"",
            "\"Which channels saw sentiment drop yesterday?\"",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(7.0),
        Inches(4.2),
        Inches(5.0),
        Inches(1.7),
        "Why bounded NLQ is the right move",
        [
            "Lower hallucination risk",
            "Reviewable interpretation",
            "Faster to implement than generic text-to-SQL",
        ],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_footer(slide, "Closest benchmark: Five9 Spotlight and Meltwater prompt-assisted analytics workflows")

    # Slide 9
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Layer C: AI-powered analytics dashboard MVP", "Use AI where trust is easiest to win")
    add_card(
        slide,
        Inches(0.72),
        Inches(1.75),
        Inches(3.75),
        Inches(4.9),
        "AI insight cards",
        [
            "Anomaly detection",
            "Spike/drop alerts",
            "Trend change summaries",
            "Threshold breach alerts",
            "Simple KPI forecasts",
        ],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_card(
        slide,
        Inches(4.78),
        Inches(1.75),
        Inches(3.75),
        Inches(4.9),
        "Trust mechanisms",
        [
            "Every insight links to the exact report slice behind it",
            "Plain-language explanation limited to known metrics and dimensions",
            "User feedback: thumbs-up / thumbs-down on insight usefulness",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(8.84),
        Inches(1.75),
        Inches(3.75),
        Inches(4.9),
        "Do not do yet",
        [
            "Causal claims with no evidence",
            "Autonomous operational actions without human review",
            "Open-ended chat answers that cannot be audited",
        ],
        fill_color=RGBColor(254, 242, 242),
        title_color=RGBColor(185, 28, 28),
    )
    add_footer(slide, "AI should reduce scanning time, not introduce ambiguity")

    # Slide 10
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Architecture recommendation", "One semantic contract should power dashboards, reports, NLQ, and AI")
    add_section_band(slide, "Core principle: one metrics and dimensions contract, many experiences", color=PRIMARY)
    add_card(
        slide,
        Inches(0.72),
        Inches(2.25),
        Inches(2.9),
        Inches(3.0),
        "Semantic layer",
        ["Canonical KPIs", "Dimensions", "Date grains", "Permissions", "Query planner"],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(3.87),
        Inches(2.25),
        Inches(2.9),
        Inches(3.0),
        "Analytics query API",
        ["Widget data", "Report data", "Exports", "AI drill-downs"],
        fill_color=RGBColor(248, 250, 252),
        title_color=TEXT,
    )
    add_card(
        slide,
        Inches(7.02),
        Inches(2.25),
        Inches(2.9),
        Inches(3.0),
        "Dashboard config",
        ["Layouts", "Widgets", "Saved views", "Shared views"],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_card(
        slide,
        Inches(10.17),
        Inches(2.25),
        Inches(2.4),
        Inches(3.0),
        "AI + NLQ",
        ["Prompt interpreter", "Anomaly jobs", "Forecast jobs", "Insight ranking"],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_footer(slide, "This architecture is practical because it avoids rebuilding logic separately for each experience")

    # Slide 11
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Quarter execution plan", "A phased delivery path that is ambitious but practical")
    add_table(
        slide,
        Inches(0.7),
        Inches(1.8),
        Inches(11.9),
        Inches(4.8),
        ["Phase", "Scope", "Output"],
        [
            ["Phase 1: Foundation", "Semantic layer, KPIs, dimensions, permissions, widget schema", "Trusted data contract and initial datasets"],
            ["Phase 2: Dashboard + Reports", "Templates, widget renderer, report builder, exports, saved/shared views", "Usable self-serve analytics surface"],
            ["Phase 3: NLQ + AI", "Prompt interpreter, interpretation confirmation, anomaly/forecast pipeline, insight cards", "Guided prompt analytics and AI insight feed"],
        ],
        header_fill=SECONDARY,
    )
    add_footer(slide, "Dependencies: stable datasets, UX alignment, and a small set of agreed metric definitions")

    # Slide 12
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Success metrics and decision criteria", "How to know the quarter delivered meaningful progress")
    add_card(
        slide,
        Inches(0.72),
        Inches(1.8),
        Inches(3.9),
        Inches(4.8),
        "Product outcomes",
        [
            "Users build and save dashboards without admin help",
            "Managers schedule recurring reports",
            "Prompt-based report creation answers common operational questions",
            "AI highlights reduce manual scanning time",
        ],
        fill_color=RGBColor(239, 246, 255),
        title_color=PRIMARY,
    )
    add_card(
        slide,
        Inches(4.72),
        Inches(1.8),
        Inches(3.9),
        Inches(4.8),
        "Suggested KPIs",
        [
            "Dashboard creation-to-save rate",
            "Report schedule adoption rate",
            "NLQ success / correction rate",
            "Percent of AI insights opened or drilled into",
            "Weekly active analytics users",
        ],
        fill_color=RGBColor(240, 253, 250),
        title_color=SECONDARY,
    )
    add_card(
        slide,
        Inches(8.72),
        Inches(1.8),
        Inches(3.9),
        Inches(4.8),
        "Go / no-go logic",
        [
            "Go if trust stays high and templates drive early usage.",
            "Slow AI expansion if users frequently correct prompt interpretation.",
            "Avoid advanced data blending until the semantic layer is stable.",
        ],
        fill_color=RGBColor(255, 251, 235),
        title_color=WARN,
    )
    add_footer(slide, "Measure behavior change, not just feature shipment")

    # Slide 13
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Risks and mitigations", "Where the plan can fail and how to contain that risk")
    add_table(
        slide,
        Inches(0.7),
        Inches(1.85),
        Inches(11.9),
        Inches(4.7),
        ["Risk", "Mitigation"],
        [
            ["Weak trust in AI output", "Ground every AI statement in visible metrics, filters, and drill-down reports."],
            ["Too much scope for one quarter", "Reuse one semantic layer and launch template-first rather than blank-canvas-first."],
            ["Data quality blocks adoption", "Start with stable datasets, label beta areas, and show metric-definition popovers."],
            ["Users do not know where to start", "Provide role-based templates, suggested widgets, and sample prompts."],
        ],
        header_fill=ACCENT,
    )
    add_footer(slide, "Main principle: contain scope, maximize trust, preserve future expansion room")

    # Slide 14
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    add_title(slide, "Appendix: primary sources", "Vendor-published pages used for this recommendation")
    add_bullets(
        slide,
        Inches(0.75),
        Inches(1.75),
        Inches(12.0),
        Inches(5.5),
        [
            "Sprinklr Help Center - Reporting Dashboards in Sprinklr Insights",
            "Sprinklr - Social Analytics & Reporting Tools Powered by AI",
            "Five9 - AI Insights",
            "Five9 - Spotlight and reporting enhancements press release",
            "Five9 - Reporting and Analytics Software",
            "Meltwater AI",
            "Meltwater Product Updates",
            "Meltwater Custom Reports",
            "Nextiva - AI-powered Customer Analytics & Reporting Software",
            "Nextiva - VoIP Analytics & Call Reports",
            "Nextiva Support - Nextiva Voice Analytics",
            "Nextiva - Creating Custom Reports",
            "Nextiva - Real-time home page widgets + customization",
        ],
        font_size=16,
    )
    add_footer(slide, "A fuller narrative and recommendation memo is included in docs/reporting_dashboard_q2_2026_recommendation.md")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    prs.save(OUT_PATH)
    print(f"Wrote {OUT_PATH}")


if __name__ == "__main__":
    build_deck()
