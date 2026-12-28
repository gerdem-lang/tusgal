"""Тусгал — local gameplay with opt-in server analysis."""
import os
from base64 import b64encode
from pathlib import Path

import streamlit as st
from questions import CHAPTERS, SCENES, QUICK
from insights import analyze

ROOT = Path(__file__).resolve().parent
st.set_page_config(page_title="Тусгал · Өөрийгөө таних аялал", page_icon="🌙", layout="wide")



def build_game():
    scene = b64encode((ROOT / "moon.png").read_bytes()).decode("ascii")
    css = (ROOT / "game.css").read_text("utf-8").replace("MOON_ART", scene)
    code = "\n".join((ROOT / name).read_text("utf-8") for name in ["portrait.js", "game.js"])
    return st.components.v2.component("tusgal", html='<div id="game" lang="mn"></div>',
                                      css=css, js=code)


st.html("""<style>
[data-testid="stHeader"], [data-testid="stToolbar"], #MainMenu, footer {display:none}
.stMainBlockContainer {padding:0 !important; max-width:100% !important}
</style>""")
def api_key():
    try:
        return os.environ.get("OPENAI_API_KEY") or st.secrets.get("OPENAI_API_KEY", "")
    except FileNotFoundError:
        return ""


game = build_game()
key = api_key()
game(key="journey",
     data={"chapters": CHAPTERS, "questions": SCENES + QUICK,
           "ai": True, "openai": bool(key), "response": st.session_state.pop("response", None)},
     on_analysis_change=lambda: analyze(key))


