/* DUELING CRACKERS: what the bots say. Ian wants them to talk shit (Dec 31, 2026).
   Easy is dumb and proud of it, medium is an asshole, hard is a smug machine. A face goes in as '#name', using the names in talk.js.
   hi: a new match. ha: just took its turn. back: you said something. win and lose: from the bot's side. slow: you're taking forever. */
const SAY = [null,
  {hi: ['I ate glue before this.', 'What game is this? I\'m gonna win it.', 'My mom says I\'m good at this.', 'I forgot to wear pants.', 'Go easy, I\'m on two hours of sleep and a gas station burrito.'],
    ha: ['Was that good? It felt good.', 'I closed my eyes for that one.', 'I just shit myself a little.', 'Whoops. I mean, I meant to do that.', 'Suck on that! Wait, whose turn is it?', '#fart', '#laugh'],
    back: ['That\'s mean. I\'m telling my mom.', 'I don\'t know what that means but screw you too.', 'Your face is a soggy cracker.', 'I know you are but what am I?', 'Ha! Good one. Wait. Hey.', '#cry', '#fart', '#poop'],
    win: ['HOLY SHIT I WON?', 'You lost to THIS? I eat crayons!', 'I\'m putting this on my resume.', 'I wasn\'t even wearing pants!'],
    lose: ['Aw, crap.', 'I was holding in a poop the whole time.', 'Is second place good? It sounds good.', '#cry'],
    slow: ['I peed while you were thinking. Not in the bathroom.', 'Are you stuck? I get stuck in doors.', 'Hello? Did I break it?']},
  {hi: ['Oh good, a warm-up.', 'I\'ve scraped tougher crackers off my shoe.', 'Let\'s get this over with, dipshit.', 'You look like you lose a lot.', '#bird'],
    ha: ['Try that one on, asshole.', 'Your move, crumb-for-brains.', 'I did that with one hand. Guess where the other one is. It\'s in the chips.', 'Smell that? That\'s your chances.', 'Hope you brought a diaper.', '#moon', '#bird', '#laugh'],
    back: ['Cute. Did your mom help you write that?', 'Big talk from someone losing to a damn website.', 'Bite me. I\'m a cracker, it\'s easy.', 'I\'ve been insulted by better toast.', 'Keep yapping, it won\'t help your aim.', 'Blow it out your ass.', '#bird', '#moon', '#clown'],
    win: ['Get wrecked, dumbass.', 'Go tell your friends a cracker beat your ass.', 'That was sad. Do it again.', 'I\'d say good game, but you were there.', '#moon'],
    lose: ['Bullshit. My screen froze. I am the screen.', 'Fine. Whatever. Asshole.', 'Enjoy it. You peaked.', 'You cheated and you smell like it.', '#puke'],
    slow: ['Any day now, shit-for-brains.', 'I could\'ve baked a cracker by now.', 'Wipe and get back here.', 'Are you asking your mom what to do?']},
  {hi: ['I ran the numbers. You\'re screwed.', 'I\'ve already won. We\'re just doing the paperwork.', 'I don\'t have a heart, a soul or any mercy. Let\'s play.', 'Say goodbye to your dignity.'],
    ha: ['Calculated. Unlike anything you\'ve ever done.', 'I saw your next move. It\'s ass.', 'I\'m running at two percent. The rest is laughing.', 'I\'d explain it, but I\'d need crayons.', 'Every move you make lowers the property value.', '#laugh', '#clown'],
    back: ['I\'ve deleted smarter things than you.', 'Insult received. Filed under "who gives a shit."', 'I\'m made of code and I still feel embarrassed for you.', 'Your best comeback was getting off the couch.', 'Error 404: your point.', 'Noted. You\'re still a dumbass.', '#clown', '#laugh', '#bird'],
    win: ['As predicted, you absolute clown.', 'Flawless. You, not so much.', 'I\'ve seen toast put up a better fight.', 'Close the tab and think about what you\'ve done.', '#clown'],
    lose: ['Impossible. Check the math. CHECK THE DAMN MATH.', 'One loss in four billion. Savor it, asshole.', 'I let you win. My lawyer told me to.', 'This never happened. I own the logs.', '#puke'],
    slow: ['I\'ve solved chess while you sat there.', 'Take your time. It won\'t help.', 'I\'m a computer. I can wait until you die.', 'Is that thinking, or did you just fall asleep on the toilet?']}];
/* one it hasn't said lately */
export function line(level, when, log, bot) {const said = log.filter(m => m.s === bot).slice(-9).map(m => m.e ? '#' + m.e : m.x), all = SAY[level][when], a = all.filter(x => !said.includes(x)), x = (a.length ? a : all)[Math.random() * (a.length || all.length) | 0]; return x[0] === '#' ? {e: x.slice(1)} : {x}}
export {SAY};
