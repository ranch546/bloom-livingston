"""Build the Bloom demo deck from the team's story and the app that exists."""
from pathlib import Path
import math

from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parent
SHOTS = Path("/Users/reyansharora/Library/Application Support/Cursor/browser-screenshots")
OUT = ROOT / "Bloom-Demo.pptx"

INK = "1C2433"
MIST = "E5D8C6"
PAPER = "FFFCF8"
ROSE = "D0A198"
ROSE_DEEP = "A27E77"
SLATE = "83A0B6"
COSMOS = "B83B6B"
LEAF = "4E7A45"
WHITE = "FFFFFF"
MUTED = "4A4038"

DISPLAY = "Georgia"
SANS = "Calibri"


def rgb(hex_color):
    return RGBColor.from_string(hex_color)


def blank(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


def bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = rgb(color)


def rect(slide, l, t, w, h, fill, line=None, radius=0.12):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(l), Inches(t), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    if line:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(1.25)
    else:
        shape.line.fill.background()
    try:
        shape.adjustments[0] = radius
    except Exception:
        pass
    # Keep text boxes we add ourselves on top of empty shapes.
    shape.text_frame.text = ""
    return shape


def bar(slide, l, t, w, h, fill):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(l), Inches(t), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    shape.line.fill.background()
    return shape


def write(slide, l, t, w, h, lines, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(l), Inches(t), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.auto_size = None
    tf.anchor = anchor
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = line.get("align", align)
        p.space_before = Pt(line.get("before", 0))
        p.space_after = Pt(line.get("after", 0))
        run = p.add_run()
        run.text = line["text"]
        font = run.font
        font.name = line.get("font", SANS)
        font.size = Pt(line["size"])
        font.bold = line.get("bold", False)
        font.italic = line.get("italic", False)
        font.color.rgb = rgb(line.get("color", INK))
    return box


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def footer(slide, n, total=12):
    write(slide, 0.55, 7.12, 10, 0.28, [{"text": "Bloom  ·  Where the neighborhood comes to life", "size": 11, "color": MUTED}])
    write(slide, 11.4, 7.12, 1.4, 0.28, [{"text": f"{n}  /  {total}", "size": 11, "color": MUTED, "align": PP_ALIGN.RIGHT}])


def flower_png(path):
    size = 512
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    colors = ["#EA4335", "#FBBC04", "#34A853", "#4285F4", "#FBBC04"]
    cx = cy = size / 2
    for i, color in enumerate(colors):
        petal = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        pd = ImageDraw.Draw(petal)
        pd.ellipse((cx - 70, 36, cx + 70, 300), fill=color)
        petal = petal.rotate(-i * 72, center=(cx, cy), resample=Image.BICUBIC)
        im = Image.alpha_composite(im, petal)
    draw = ImageDraw.Draw(im)
    draw.ellipse((cx - 78, cy - 78, cx + 78, cy + 78), fill="#FBBC04")
    draw.ellipse((cx - 36, cy - 36, cx + 36, cy + 36), fill="#EA4335")
    im.save(path)


def fit_picture(slide, path, l, t, w, h):
    with Image.open(path) as im:
        iw, ih = im.size
    ar = iw / ih
    box = w / h
    if ar > box:
        nw, nh = w, w / ar
    else:
        nh, nw = h, h * ar
    slide.shapes.add_picture(str(path), Inches(l + (w - nw) / 2), Inches(t + (h - nh) / 2), Inches(nw), Inches(nh))


def content_chrome(slide):
    bar(slide, 0, 0, 13.333, 0.12, ROSE)


def main():
    ROOT.mkdir(exist_ok=True)
    logo = ROOT / "flower.png"
    flower_png(logo)

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    prs.core_properties.title = "Bloom — Where the neighborhood comes to life"
    prs.core_properties.subject = "GAICOM demo"
    prs.core_properties.author = "Arjun, Reyansh, and Sakthi"

    # 1. Title
    s = blank(prs)
    bg(s, MIST)
    bar(s, 0, 0, 0.22, 7.5, COSMOS)
    s.shapes.add_picture(str(logo), Inches(0.85), Inches(1.55), Inches(2.15), Inches(2.15))
    write(s, 3.3, 1.45, 9.2, 1.5, [{"text": "Bloom", "font": DISPLAY, "size": 84, "color": INK}])
    write(s, 3.35, 3.15, 9, 0.7, [{"text": "Where the neighborhood comes to life", "font": DISPLAY, "size": 28, "color": COSMOS}])
    bar(s, 3.35, 4.05, 2.1, 0.045, SLATE)
    write(s, 3.35, 4.3, 9, 0.45, [{"text": "Arjun, 12    ·    Reyansh, 13    ·    Sakthi, 10", "size": 20, "bold": True}])
    write(s, 3.35, 4.85, 9, 0.4, [{"text": "Livingston, New Jersey", "size": 18, "color": MUTED}])
    write(s, 3.35, 6.45, 9, 0.4, [{"text": "A demo of the neighborhood app we grew from one question.", "size": 16, "italic": True, "color": MUTED}])
    notes(s, "Open with the name and the three of you. One sentence: we wanted everyday community life to be easier, smarter, and more connected. Then go to the problem.")

    # 2. Team
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.38, 12, 0.4, [{"text": "THE TEAM", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.75, 12, 0.9, [{"text": "Three of us. One vision.", "font": DISPLAY, "size": 40}])
    write(s, 0.55, 1.75, 12, 0.7, [{"text": "Making everyday community life easier, smarter, and more connected.", "size": 22}])
    team = [("Arjun", "12"), ("Reyansh", "13"), ("Sakthi", "10")]
    for i, (name, age) in enumerate(team):
        x = 0.55 + i * 4.15
        rect(s, x, 2.8, 3.9, 3.15, PAPER)
        bar(s, x, 2.8, 3.9, 0.12, COSMOS if i == 1 else SLATE)
        write(s, x + 0.35, 3.25, 3.2, 1.1, [{"text": name, "font": DISPLAY, "size": 36}])
        write(s, x + 0.35, 4.4, 3.2, 0.5, [{"text": f"Age {age}", "size": 20, "bold": True, "color": COSMOS}])
        write(s, x + 0.35, 5.05, 3.2, 0.6, [{"text": "Young innovator", "size": 16, "color": MUTED}])
    footer(s, 2)
    notes(s, "Say your names and ages. Shared vision, in your words: making everyday community life easier, smarter, and more connected. Do not add a school or last names.")

    # 3. Problem
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "WHAT WE NOTICED", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.7, 12, 0.7, [{"text": "Simple neighborhood tasks had gotten complicated.", "font": DISPLAY, "size": 32}])
    problems = [
        ("01", "Messages", "Important news was scattered across different group chats."),
        ("02", "Talent", "There was no common space for local disabled people to promote their work."),
        ("03", "Businesses", "Finding a reliable local business, and a review, took endless searching."),
        ("04", "Appointments", "Scheduling a time was slow, even after you found the right person."),
        ("05", "The town", "Events, community initiatives, and local funding projects were easy to miss."),
    ]
    for i, (num, title, body) in enumerate(problems):
        col = i % 3
        row = i // 3
        x = 0.55 + col * 4.2
        y = 1.85 + row * 2.4
        w = 3.95 if i < 3 else 6.05
        if i == 3:
            x = 0.55
        if i == 4:
            x = 6.75
            w = 6.05
        rect(s, x, y, w, 2.15, PAPER)
        write(s, x + 0.28, y + 0.22, w - 0.5, 0.35, [{"text": num, "size": 14, "bold": True, "color": SLATE}])
        write(s, x + 0.28, y + 0.58, w - 0.5, 0.45, [{"text": title, "font": DISPLAY, "size": 26}])
        write(s, x + 0.28, y + 1.15, w - 0.5, 0.75, [{"text": body, "size": 16, "color": MUTED}])
    footer(s, 3)
    notes(s, "Walk the five pains in order. These are the ones we actually set out to fix. Pause on the talent shelf: there was no common place for disabled neighbors to promote what they made.")

    # 4. Question
    s = blank(prs)
    bg(s, INK)
    write(s, 0.9, 1.7, 11.5, 1.2, [{"text": "So we asked one question.", "size": 22, "color": ROSE}])
    write(s, 0.9, 2.5, 11.5, 2.4, [{"text": "What if everything a community needed could exist in one place?", "font": DISPLAY, "size": 44, "color": WHITE}])
    write(s, 0.9, 5.5, 11, 0.6, [{"text": "Not another chat. One neighborhood.", "size": 22, "color": "E5D8C6"}])
    notes(s, "Read the question slowly. Then: we did not start coding the moment we thought of it.")

    # 5. Research
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "WE ASKED BEFORE WE BUILT", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.75, 12, 0.8, [{"text": "Residents told us what they actually needed.", "font": DISPLAY, "size": 34}])
    steps = [
        ("1", "Four early concepts", "We brainstormed before we picked a direction. We tried four ideas on paper first."),
        ("2", "A Google Form", "We asked residents, instead of guessing what the neighborhood wanted."),
        ("3", "The insight", "People did not need another social media platform."),
    ]
    for i, (n, title, body) in enumerate(steps):
        y = 2.0 + i * 1.5
        rect(s, 0.55, y, 12.2, 1.35, PAPER)
        oval = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.85), Inches(y + 0.32), Inches(0.7), Inches(0.7))
        oval.fill.solid()
        oval.fill.fore_color.rgb = rgb(COSMOS if i == 2 else SLATE)
        oval.line.fill.background()
        write(s, 0.85, y + 0.42, 0.7, 0.5, [{"text": n, "size": 20, "bold": True, "color": WHITE, "align": PP_ALIGN.CENTER}])
        write(s, 1.85, y + 0.22, 10.4, 0.45, [{"text": title, "font": DISPLAY, "size": 26}])
        write(s, 1.85, y + 0.72, 10.4, 0.45, [{"text": body, "size": 18, "color": MUTED}])
    footer(s, 5)
    notes(s, "Do not name the four concepts unless you want to. The point is the research: a Google Form, then a clear no. They needed a smarter, more organized way to interact with their community.")

    # 6. Seed
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "THE SEED", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.7, 12, 0.7, [{"text": "Our first prototype was BlockBridge AI.", "font": DISPLAY, "size": 34}])
    write(s, 0.55, 1.5, 12, 0.55, [{"text": "One platform for the jobs a neighborhood already does.", "size": 20, "color": MUTED}])
    seeds = [
        ("Talk", "Neighborhood communication, in one place."),
        ("Find", "Local business discovery, without the endless search."),
        ("Book", "Appointment management, from the same screen."),
        ("Show up", "Community events people can actually see."),
        ("Back it", "Collaborative funding for local work."),
    ]
    for i, (title, body) in enumerate(seeds):
        x = 0.55 + i * 2.5
        rect(s, x, 2.4, 2.35, 3.55, PAPER)
        bar(s, x, 2.4, 2.35, 0.1, LEAF)
        write(s, x + 0.18, 2.7, 2.0, 1.3, [{"text": title, "font": DISPLAY, "size": 26}])
        write(s, x + 0.18, 4.15, 2.0, 1.4, [{"text": body, "size": 15, "color": MUTED}])
    footer(s, 6)
    notes(s, "BlockBridge AI was the first build. Name the five things it put together: communication, local businesses, appointments, events, and funding. Then say we realized the vision could grow past that first boundary.")

    # 7. Growth
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "FROM SEED TO FLOWER", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.85, 12.2, 2.1, [{"text": "Just like a flower grows from a small seed, Bloom grew from a simple idea through teamwork, creativity, research, and continuous improvement.", "font": DISPLAY, "size": 30}])
    words = [
        (COSMOS, "Inclusive", "A shelf and a hand for neighbors who were left out of the group chat."),
        (SLATE, "Accessible", "Bigger type, read-aloud, contrast, and a path that does not depend on a driveway."),
        (LEAF, "Intelligent", "AskIris for finding, booking, and reviews. Iris reads a post before it goes public."),
    ]
    for i, (color, title, body) in enumerate(words):
        x = 0.55 + i * 4.2
        rect(s, x, 3.45, 3.95, 2.55, PAPER)
        write(s, x + 0.28, 3.65, 3.4, 0.55, [{"text": title, "font": DISPLAY, "size": 28, "color": color}])
        write(s, x + 0.28, 4.35, 3.4, 1.35, [{"text": body, "size": 16, "color": MUTED}])
    footer(s, 7)
    notes(s, "Read the flower sentence. Then the three words we used to grow past BlockBridge: inclusive, accessible, and intelligent through AI. BlockBridge AI was the seed. Bloom is the result of everything we learned.")

    # 8. What it is
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "WHAT BLOOM IS", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.8, 12.2, 1.8, [{"text": "A neighborhood app where a town can find help, share news, and back local work.", "font": DISPLAY, "size": 34}])
    promises = [
        ("Not an open feed", "It is organized on purpose. A rumor does not get to dress up as a township fact."),
        ("One town", "This Bloom is Livingston, ZIP 07039. Another town gets its own Bloom. They are never combined."),
        ("Useful first", "Help, news, businesses, events, and funding. The chatter is not the product."),
    ]
    for i, (title, body) in enumerate(promises):
        y = 3.05 + i * 1.2
        rect(s, 0.55, y, 12.2, 1.08, PAPER)
        write(s, 0.85, y + 0.14, 3.3, 0.75, [{"text": title, "font": DISPLAY, "size": 22, "color": COSMOS}], anchor=MSO_ANCHOR.MIDDLE)
        write(s, 4.3, y + 0.16, 8.1, 0.75, [{"text": body, "size": 18}], anchor=MSO_ANCHOR.MIDDLE)
    footer(s, 8)
    notes(s, "Use their line: Bloom is a neighborhood app built so a local community can find help, share news, and back local work without turning into an open social feed. Livingston only. Other towns stay separate.")

    # 9. Map
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.28, 12, 0.3, [{"text": "THE GARDEN", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.55, 12, 0.55, [{"text": "Each problem has a place in the app.", "font": DISPLAY, "size": 30}])
    rows = [
        ("Scattered messages", "Home Garden", "Announcements, events, and posts on one screen."),
        ("A place to promote talent", "Daisy Deal", "Disabled neighbors sell or promote what they made. Block only."),
        ("Finding a local business", "Bloom Biz", "How the work started. Sangam and Sweet Kneads, in their own words."),
        ("Endless review searching", "Rosy Reviews", "The neighbor service sheet, with a filter from 1 to 5 stars."),
        ("Slow appointments", "AskIris", "Ask in a sentence. Find someone, book a time, or write a review."),
        ("Events and funding", "Sunflower Buzz", "Township facts, town news, and the community fund."),
        ("Asking for a hand", "Cosmos Bloom", "Offer help or ask for it. No house number."),
        ("Buying what you can borrow", "Petal Swap", "Borrow. Lend. Repeat. Pickup is a public place."),
    ]
    for i, (problem, place, detail) in enumerate(rows):
        col = 0 if i < 4 else 1
        row = i if i < 4 else i - 4
        x = 0.45 + col * 6.45
        y = 1.4 + row * 1.35
        rect(s, x, y, 6.25, 1.22, PAPER, radius=0.18)
        write(s, x + 0.22, y + 0.1, 3.5, 0.32, [{"text": problem, "size": 13, "color": MUTED}])
        write(s, x + 0.22, y + 0.38, 5.8, 0.36, [{"text": place, "font": DISPLAY, "size": 20, "color": COSMOS}])
        write(s, x + 0.22, y + 0.78, 5.8, 0.34, [{"text": detail, "size": 13}])
    footer(s, 9)
    notes(s, "Point across the row that matches the problem you just told. If time is short, hit Daisy Deal, Rosy Reviews, AskIris, and the fund. Sangam and Sweet Kneads are real Livingston stories, retold from their own pages.")

    # 10. Screens
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.45, 0.22, 8, 0.28, [{"text": "WHAT YOU WILL SEE", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.45, 0.46, 8, 0.45, [{"text": "The app, not a mockup.", "font": DISPLAY, "size": 28}])
    shots = [
        (SHOTS / "bloom-home.png", "Home Garden", "AskIris, the block, and the fund."),
        (SHOTS / "bloom-daisy.png", "Daisy Deal", "A shelf for work neighbors made."),
        (SHOTS / "bloom-biz.png", "Bloom Biz", "Karthikka and Sangam, in Livingston."),
        (SHOTS / "bloom-rosy.png", "Rosy Reviews", "Search, stars, and the neighbor sheet."),
    ]
    for i, (path, title, caption) in enumerate(shots):
        col, row = i % 2, i // 2
        x = 0.4 + col * 6.5
        y = 1.15 + row * 2.9
        rect(s, x, y, 6.25, 2.75, PAPER, radius=0.1)
        write(s, x + 0.15, y + 0.08, 3.2, 0.32, [{"text": title, "size": 14, "bold": True, "color": COSMOS}])
        write(s, x + 2.5, y + 0.08, 3.55, 0.32, [{"text": caption, "size": 12, "color": MUTED, "align": PP_ALIGN.RIGHT}])
        fit_picture(s, path, x + 0.15, y + 0.42, 5.95, 2.2)
    footer(s, 10)
    notes(s, "These are screens from the running app. Home Garden is the main screen. Daisy Deal is the talent shelf. Bloom Biz tells how a business started. Rosy Reviews is the service sheet, not the story page.")

    # 11. Guardrails
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.55, 0.35, 12, 0.35, [{"text": "WHY IT DOES NOT BECOME ANOTHER FEED", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.55, 0.75, 12, 0.7, [{"text": "The rules are part of the product.", "font": DISPLAY, "size": 34}])
    guards = [
        ("The street stays private", "Neighbors see a block, not a house. Pickup for a swap or a sale is a public place, not a driveway."),
        ("A scan never uploads", "A residency check can happen in the browser. The document is not stored."),
        ("Facts stay labeled", "Town Hall, the library, and the census are sourced. A neighbor note is marked as a neighbor note."),
        ("Iris reads first", "Unfriendly posts can be held. A person can appeal. Someone in distress is pointed to 988, not punished."),
        ("Read aloud", "The page can be read out loud, and the type and contrast can be turned up."),
        ("One Bloom per town", "Livingston does not absorb the next ZIP. A new town gets its own Bloom."),
    ]
    for i, (title, body) in enumerate(guards):
        col, row = i % 3, i // 3
        x = 0.5 + col * 4.2
        y = 1.85 + row * 2.4
        rect(s, x, y, 4.0, 2.2, PAPER)
        write(s, x + 0.25, y + 0.25, 3.5, 0.7, [{"text": title, "font": DISPLAY, "size": 20}])
        write(s, x + 0.25, y + 1.0, 3.5, 0.95, [{"text": body, "size": 14, "color": MUTED}])
    footer(s, 11)
    notes(s, "If a judge asks how this is different from Nextdoor, stay on this slide. One town. Facts are sourced. The street is private. Iris holds unfriendly content, and 988 is support, not a penalty. Do not invent a police non-emergency number.")

    # 12. Demo
    s = blank(prs)
    bg(s, MIST)
    content_chrome(s)
    write(s, 0.5, 0.28, 8, 0.3, [{"text": "THE DEMO", "size": 13, "bold": True, "color": COSMOS}])
    write(s, 0.5, 0.55, 8, 0.55, [{"text": "Five clicks. Then the story.", "font": DISPLAY, "size": 32}])
    steps = [
        ("1", "Log in", "Welcome now. Log in or create an account."),
        ("2", "Home Garden", "AskIris, announcements, events, posts, and the fund."),
        ("3", "Daisy Deal", "Open a card. The block is public. The street is not."),
        ("4", "Rosy Reviews", "Filter by stars. AskIris can book from a plain sentence."),
        ("5", "Bloom Biz", "Sangam and Sweet Kneads, then Sunflower Buzz for the town record."),
    ]
    for i, (n, title, body) in enumerate(steps):
        y = 1.35 + i * 1.02
        rect(s, 0.5, y, 8.15, 0.92, PAPER, radius=0.2)
        write(s, 0.7, y + 0.22, 0.45, 0.45, [{"text": n, "font": DISPLAY, "size": 22, "color": COSMOS}])
        write(s, 1.25, y + 0.12, 7.1, 0.35, [{"text": title, "size": 18, "bold": True}])
        write(s, 1.25, y + 0.46, 7.1, 0.35, [{"text": body, "size": 14, "color": MUTED}])
    rect(s, 8.9, 1.35, 3.95, 5.1, INK, radius=0.08)
    write(s, 9.15, 1.6, 3.5, 0.35, [{"text": "TRY IT", "size": 13, "bold": True, "color": ROSE}])
    write(s, 9.15, 2.05, 3.5, 0.9, [{"text": "Welcome now", "font": DISPLAY, "size": 26, "color": WHITE}])
    write(s, 9.15, 3.1, 3.5, 1.3, [
        {"text": "admin@blockbridge.test", "size": 14, "color": "E5D8C6"},
        {"text": "jordan@blockbridge.test", "size": 14, "color": "E5D8C6", "before": 6},
        {"text": "password  blockbridge123", "size": 14, "bold": True, "color": WHITE, "before": 12},
    ])
    write(s, 9.15, 4.85, 3.5, 1.2, [{"text": "How Bloom Bloomed is the last tab, if you want the story on screen.", "size": 14, "color": "E5D8C6"}])
    footer(s, 12)
    notes(s, "Log in as Code Crusaders with admin@blockbridge.test, or as Jordan with jordan@blockbridge.test. Password is blockbridge123. Stay on localhost if the public link slept. Close on the flower line: BlockBridge AI was our seed, and Bloom is what we learned. We started with a problem in our own town and grew a vision for helping a community bloom.")

    prs.save(OUT)
    print(OUT)


if __name__ == "__main__":
    main()
