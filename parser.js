// A browser-sized adaptation of NutriTrack Studio's services/quicklog.py.
// Portion defaults come from the project's starter food catalogue.
const mealParser = (() => {
  const {ALIASES,NUMBERS,SIZES,UNITS,WEIGHTS} = {
  "ALIASES": {
    "Egg (boiled)": "egg|eggs|boiled eggs|boiled egg|anda|ande|अंडा|अंडे|उबले अंडे",
    "Roti (cooked)": "rotis|roti|chapati|chapatis|phulka|रोटी|रोटियां|रोटियाँ|चपाती",
    "Masala chai": "chai|tea|milk tea|चाय",
    "White rice (cooked)": "rice|chawal|चावल|भात",
    "Dal (cooked)": "dal|daal|दाल|dal tadka|lentils|lentil soup",
    "Rajma (boiled)": "rajma|राजमा",
    "Chole (boiled)": "chana|chole|छोले",
    "Paneer": "paneer|पनीर",
    "Milk (whole)": "milk|doodh|दूध",
    "Curd (whole milk)": "curd|dahi|दही|yogurt",
    "Banana": "bananas|kela|kele|केले|केला",
    "Apple": "apples|seb|सेब",
    "Paratha": "parathe|parathas|पराठा|पराठे",
    "Chicken breast (cooked)": "chicken breast|chicken|चिकन",
    "Rolled oats (raw)": "oats|oatmeal|ओट्स",
    "White bread": "bread|toast|ब्रेड",
    "Chicken biryani": "biryani|बिरयानी",
    "Almonds": "badam|बादाम",
    "Paneer curry": "paneer masala|paneer butter masala",
    "White rice (raw)": "raw rice",
    "Chicken breast (raw)": "raw chicken"
  },
  "NUMBERS": [
    "half aadha आधा",
    "a an one ek एक",
    "two do दो",
    "three teen तीन",
    "four chaar char चार",
    "five paanch पांच पाँच",
    "six chhe छह",
    "seven saat सात",
    "eight aath आठ",
    "nine nau नौ",
    "ten das दस"
  ],
  "UNITS": {
    "g": "g gram grams gm gms ग्राम",
    "kg": "kg किलो",
    "piece": "piece pieces slices slice pc pcs",
    "bowl": "bowl bowls katori katoris कटोरी",
    "cup": "cup cups कप",
    "glass": "glass glasses गिलास",
    "plate": "plate plates प्लेट",
    "spoon": "tbsp spoon spoons चम्मच"
  },
  "SIZES": {
    "bowl": 150,
    "cup": 150,
    "glass": 200,
    "plate": 250,
    "spoon": 15
  },
  "WEIGHTS": {
    "Roti (cooked)": 40,
    "White rice (cooked)": 150,
    "White rice (raw)": 50,
    "Brown rice (cooked)": 150,
    "Rolled oats (raw)": 40,
    "White bread": 30,
    "Whole wheat bread": 30,
    "Dosa (plain)": 100,
    "Idli (steamed)": 40,
    "Poha (cooked)": 150,
    "Pasta (cooked)": 150,
    "Dal (cooked)": 150,
    "Rajma (boiled)": 150,
    "Chole (boiled)": 150,
    "Soya chunks (dry)": 30,
    "Milk (whole)": 200,
    "Curd (whole milk)": 150,
    "Paneer": 100,
    "Egg (boiled)": 50,
    "Cheddar cheese": 30,
    "Chicken breast (cooked)": 120,
    "Chicken breast (raw)": 120,
    "Rohu fish (raw)": 120,
    "Salmon (cooked)": 120,
    "Banana": 120,
    "Apple": 150,
    "Mango": 150,
    "Orange": 130,
    "Potato (boiled)": 150,
    "Spinach (raw)": 80,
    "Tomato (raw)": 100,
    "Broccoli (raw)": 100,
    "Almonds": 25,
    "Peanut butter": 20,
    "Walnuts": 25,
    "Ghee": 10,
    "Samosa": 60,
    "Pizza (cheese)": 100,
    "French fries": 100,
    "Masala chai": 150,
    "Paratha": 75,
    "Chicken biryani": 250,
    "Paneer curry": 150
  }
};

  const names = new Map(), numbers = new Map(), units = new Map();
  for (const label of Object.keys(WEIGHTS)) {
    names.set(label.toLowerCase(),label);
    if (!label.includes('(raw)')) names.set(label.split(' (')[0].toLowerCase(),label);
    for (const alias of (ALIASES[label] || '').split('|')) if(alias) names.set(alias,label);
  }
  NUMBERS.forEach((line,i)=>line.split(' ').forEach(word=>numbers.set(word,i||.5)));
  Object.entries(UNITS).forEach(([u,line])=>line.split(' ').forEach(key=>units.set(key,u)));
  const options = m=>Array.from(m.keys()).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[().+?]/g,'\\$&')).join('|');
  const grammar = new RegExp('(?:^|\\s)(?:(\\d+(?:\\.\\d+)?|'+options(numbers)+')\\s*)?(?:('+options(units)+')\\s+(?:of )?)?('+options(names)+')(?=$|\\s)','gu');
  const na = 'Try “2 roti and 1 katori dal” or choose an example.';
  return function parse(text) {
    const line = text.toLowerCase().replace(/[०-९]/g, c=>String(c.charCodeAt(0)-2406))
      .replace(/\b1\/2(?!\d)/g,'0.5').replace(/\bhalf (a|an) /g,'half ')
      .replace(/[.,!?।;:+](?!\d)/g,' ').replace(/\s+/g,' ').trim();
    if(!line) return {error:na};
    if(/-\s*\d/.test(line))return {error:'Enter a positive amount for each food.'};
    const items=[];
    for (const [,n,u,f] of line.matchAll(grammar)) {
      const label=names.get(f), unit=units.get(u) || 'piece';
      const count=numbers.get(n) ?? Number(n||1);
      const grams=count*({g:1,kg:1000}[unit] || SIZES[unit] || WEIGHTS[label]);
      if(!(grams >= 0.1 && grams <= 5000)) return {error:'Check the quantity. Each portion should be between 0.1 g and 5,000 g.'};
      items.push({label, grams:Math.round(10*grams)/10, estimated:unit!=='kg' && unit!=='g'});
    }
    return items.length ? {items} : {error:na};
  };
})();
if (typeof module !== 'undefined') module.exports = mealParser;
if (typeof document !== 'undefined') {
  const form=document.querySelector('#sampler'), entry=document.querySelector('#entry'), results=form.querySelector('.results');
  const para = text => {const p=document.createElement('p');p.textContent=text;results.append(p)};
  const show = () => {
    const result=mealParser(entry.value);
    results.replaceChildren();
    if(result.error) return para(result.error);
    para(result.items.length + (result.items.length===1?' food matched':' foods matched'));
    for(const item of result.items){
      const row=document.createElement('div'), amount=document.createElement('span');
      row.textContent=item.label;
      amount.textContent=(item.estimated?'≈ ':'')+item.grams+' g';
      row.append(amount);results.append(row);
    }
    para('Portion weights are estimates. Unrecognised foods may be skipped.');
  };
  form.addEventListener('submit',e=>{e.preventDefault();show()});
  entry.addEventListener('input',()=>{results.replaceChildren();para('Select “Break down meal” to update the portions.')});
  entry.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();show()}});
  for(const btn of form.querySelectorAll('[data-sample]'))btn.onclick=()=>{entry.value=btn.dataset.sample;show()};
  show();
}

