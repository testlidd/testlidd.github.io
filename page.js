{
  // The example task. The wrong step is the one with ok:false.
  const steps = [
    ['The stock is 10 mM, which is 10,000 µM.', 'This step holds. 1 mM is 1,000 µM, so 10 mM is 10,000 µM.'],
    ['10,000 ÷ 50 is 200, so dilute it 200 times.', 'This step holds. The stock is 200 times stronger than the target.'],
    ['For 2 mL, take 2,000 ÷ 200 = 100 µL of stock.', 'Right. 2,000 ÷ 200 is 10, not 100. The solution would come out ten times too strong, so this answer fails.', true],
    ['Add 1,900 µL of buffer to reach 2 mL.', 'The sum follows from the step before it, so the mistake starts earlier. Look one step up.'],
  ];
  const box = document.querySelector('.steps'), note = document.querySelector('.note');
  for (const [text, reply, wrong] of steps) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      for (const o of box.children) { o.setAttribute('aria-pressed', o === b); o.classList.remove('hit'); }
      if (wrong) b.classList.add('hit');
      note.textContent = reply;
    };
    box.append(b);
  }
}
