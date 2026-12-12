import re

def safe_regex(pattern, text, group=1):
    try:
        m = re.search(pattern, text, re.I | re.S)
        return m.group(group).strip() if m else None
    except:
        return None

def safe_block(text, start, ends):
    try:
        pattern = rf"{start}[\s\S]*?(?={'|'.join(ends)}|$)"
        m = re.search(pattern, text, re.I)
        return m.group(0).strip() if m else None
    except:
        return None
