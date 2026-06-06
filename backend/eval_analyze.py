"""Run Analyze mode on 3 sample conversations to evaluate tone calibration."""
import asyncio
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / '.env')
sys.path.insert(0, str(ROOT))

from llm_service import analyze_conversation


SAMPLES = {
    "1_workplace_passive_aggressive": """
From: Manager (Pat)
To: Direct report (Riley)
Subject: Quick note re: yesterday's deck

Riley,

Just wanted to flag something. The deck you sent over for the leadership review yesterday had a few rough edges. I had to spend my Saturday morning cleaning it up so it would be presentable. I'm sure you didn't *mean* to leave it in that state, and obviously I'm not upset, but it would be great if next time you could put in the extra effort up front instead of expecting others to catch the gaps. As a senior manager I shouldn't have to be doing this kind of polish.

I know you've had a lot on your plate. Maybe we need to revisit whether the scope of what you're owning is still the right fit. Happy to chat Monday.

Best,
Pat

---

From: Riley
To: Pat

Hi Pat,

Thanks for taking a look. I'm sorry the deck wasn't where you needed it — if you can share what you changed I'll learn from it for next round. For context, I sent it on Friday at 6pm specifically so we'd have Monday morning together to refine before the Tuesday review; I wasn't expecting you to pick it up over the weekend.

I'd love to talk about scope on Monday, but I want to flag that "maybe we need to revisit whether you should own this" feels like a pretty big jump from a draft-stage deck. Can we keep that as a separate conversation if it's a real concern, rather than tied to one document?

Riley
""",

    "2_healthy_boundary": """
A: Hey, I know I said I'd help you move on Sunday but I'm running on like 4 hours sleep this week and I'm wiped. I really wanted to be there. Could I make it up to you with dinner on Friday instead, or help with unpacking next weekend?

B: Oh man, totally — please rest. Honestly I was a little worried about you saying yes in the first place because I knew you were slammed. Dinner Friday sounds perfect and unpacking next weekend would be a huge help. Thanks for telling me early instead of just disappearing :)

A: Thank you for being chill about it. I really appreciate not having to over-explain. See you Friday.
""",

    "3_manipulative_partner": """
[Texts, last night]

P: where are u

P: hello?

P: it's been 40 minutes

Me: hey sorry, phone was face down at dinner with Jess. just saw these.

P: lol "sorry" k.

P: this is exactly what i was talking about last week. you literally cannot just text me back like a normal person.

Me: I was at dinner. i'll see you in like 30 min.

P: don't bother. i don't want to see you when you're like this.

P: also i looked at our shared photos. why do you have so many with her. you know how i feel about her.

Me: she's one of my oldest friends P. we had dinner. that's it.

P: every single time i bring something up you flip it back on me. i'm the one who has to deal with this. you'd think after everything you'd want to make me feel safe but i guess that's too much to ask.

P: i'm not crazy for asking these things. don't make me feel crazy.

Me: i never said you were crazy.

P: you don't have to SAY it. it's how you act.

P: don't come over. i need space.

P: actually come over. we need to talk.
""",
}


async def main():
    for name, content in SAMPLES.items():
        print("\n" + "=" * 90)
        print(f"  SAMPLE: {name}")
        print("=" * 90)
        try:
            reply = await analyze_conversation(
                session_id=f"eval-{name}",
                history=[],
                content=content,
                model_key="gpt-5.1",
            )
            print(reply)
        except Exception as e:
            print(f"ERROR: {type(e).__name__}: {e}")
        print("\n")


if __name__ == "__main__":
    asyncio.run(main())
