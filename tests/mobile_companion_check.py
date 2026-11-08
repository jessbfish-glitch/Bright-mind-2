# Mobile companion scroll/overlap check (paste body into browser_automation)
await page.set_viewport_size({"width": 390, "height": 844})
cdp = await page.context.new_cdp_session(page)
await cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})

SCROLLS = """() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 5 && ['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e => (e.dataset.testid||e.tagName)+':'+Math.round(e.scrollTop)).concat(['win:'+Math.round(scrollY)])"""
STATE = """() => { const w=document.querySelector('[data-testid=floating-companion]'); const b=document.querySelector('[data-testid=floating-companion-button]'); if(!w||!b) return null; const r=b.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2; const hit=document.elementFromPoint(cx,cy); return {scrolling:w.dataset.scrolling, z:w.style.zIndex, op:w.style.opacity, tap:b.dataset.tapEnabled, pe:getComputedStyle(b).pointerEvents, ta:b.style.touchAction, cx:Math.round(cx), cy:Math.round(cy), hitInComp: w.contains(hit), hit: hit ? (hit.dataset.testid||hit.tagName+'.'+(hit.className||'').toString().slice(0,40)) : null}; }"""
OVERLAP = """() => { const w=document.querySelector('[data-testid=floating-companion]'); const out=[]; let n=0; document.querySelectorAll('button, a, input, textarea, select, [role=button]').forEach(el => { if (w && w.contains(el)) return; const r=el.getBoundingClientRect(); if (r.width<4||r.height<4) return; const cx=r.left+r.width/2, cy=r.top+r.height/2; if (cx<0||cy<0||cx>innerWidth||cy>innerHeight) return; n++; const hit=document.elementFromPoint(cx,cy); if (hit && w && w.contains(hit)) out.push(el.dataset.testid||el.tagName+':'+(el.innerText||'').slice(0,20)); }); return {checked:n, coveredByCompanion:out}; }"""

async def touch_drag(x, y, dx, dy, steps=8, probe=True):
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    mid = None
    for i in range(1, steps + 1):
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * i / steps, "y": y + dy * i / steps}]})
        await page.wait_for_timeout(30)
        if probe and i == steps // 2:
            mid = await page.evaluate(STATE)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    return mid

async def check_route(label):
    await page.wait_for_timeout(2500)
    st = await page.evaluate(STATE)
    print(f"[{label}] idle state:", st)
    before = await page.evaluate(SCROLLS)
    print(f"[{label}] scroll before:", before)
    mid = await touch_drag(st["cx"], st["cy"] + 100, 0, -320)
    print(f"[{label}] DURING drag from companion:", mid)
    await page.wait_for_timeout(300)
    after = await page.evaluate(SCROLLS)
    print(f"[{label}] scroll after:", after, "CHANGED" if after != before else "NO SCROLL")
    await page.wait_for_timeout(1600)
    print(f"[{label}] 1.6s after:", await page.evaluate(STATE))
    print(f"[{label}] overlap:", await page.evaluate(OVERLAP))
