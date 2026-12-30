const bar = document.querySelector('.topbar');
const menu = bar.querySelector('.menu');
const links = [...document.querySelectorAll('nav a')];
const sections = links.map(link => document.querySelector(link.hash));

function setMenu(expanded) {
  menu.setAttribute('aria-expanded', String(expanded));
  menu.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  bar.classList.toggle('open', expanded);
}
menu.addEventListener('click', event => {
  const opening = !bar.classList.contains('open');
  setMenu(opening);
  // The nav precedes the mobile toggle in keyboard order.
  if (opening && event.detail === 0) links[0].focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && bar.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
bar.addEventListener('focusout', event => {
  if (!bar.contains(event.relatedTarget)) setMenu(false);
});
window.matchMedia('(max-width: 820px)').addEventListener('change', () => setMenu(false));

function updateNav() {
  bar.classList.toggle('scrolled', window.scrollY > 36);
  const atBottom = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
  let active = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= Math.max(105, innerHeight * .32) || atBottom) active = index;
  });
  if (links[active].hasAttribute('aria-current')) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[active].setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', updateNav, {passive:true});
window.addEventListener('resize', updateNav);
window.addEventListener('pageshow', updateNav);
updateNav();

const dialog = document.querySelector('dialog');
const detail = dialog.querySelector('.detail');
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

function showDetail(title, media, contents, category = '') {
  const heading = document.createElement('h3');
  heading.id = 'detail-title';
  heading.textContent = title;
  const text = document.createElement('div');
  text.className = 'detail-body';
  text.append(category, heading, contents);
  detail.replaceChildren(media, text);
  dialog.showModal();
  dialog.scrollTop = 0;
}

for (const project of document.querySelectorAll('article.project')) {
  const open = project.querySelector('button');
  open.addEventListener('click', () => {
    const media = project.querySelector('.cover').cloneNode(true);
    const contents = project.querySelector('template').content.cloneNode(true);
    const category = project.querySelector('.tech').cloneNode(true);
    showDetail(open.textContent, media, contents, category);
  });
}
for (const link of document.querySelectorAll('.credentials a')) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const title = link.querySelector('span').firstChild.textContent;
    const media = new Image();
    media.alt = title + ' certificate, ' + link.querySelector('small').textContent;
    media.src = link.href;
    const fullSize = document.createElement('a');
    fullSize.href = link.href;
    fullSize.target = '_blank';
    fullSize.rel = 'noopener';
    fullSize.className = 'link-arrow';
    fullSize.append('Open full size', link.querySelector('svg:last-child').cloneNode(true));
    showDetail(title, media, fullSize);
  });
}

const copyButton = document.querySelector('.email button');
const email = document.querySelector('.email a');
const message = document.querySelector('.email [role=status]');
let resetTimer;
copyButton.addEventListener('click', async () => {
  clearTimeout(resetTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    copyButton.querySelector('use').setAttribute('href', '#check');
    message.textContent = 'Email copied!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    message.textContent = 'Email selected. Copy it with your device’s copy command.';
  }
  resetTimer = setTimeout(() => {
    message.textContent = '';
    copyButton.querySelector('use').setAttribute('href', '#copy');
  }, 2800);
});
document.querySelector('#year').textContent = new Date().getFullYear();

// All audio is opt-in. Stop the loop when the page leaves the foreground.
const audio = document.querySelector('#ambience');
const sound = document.querySelector('.audio-control');
const audioState = document.querySelector('.audio-state');
function updateSound(){
  audioState.textContent=audio.paused ? 'Sound off' : 'Sound on';
  sound.setAttribute('aria-pressed',String(!audio.paused));
}
sound.addEventListener('click', async () => {
  if(!audio.paused){audio.pause();return}
  audio.volume=.46;
  try{await audio.play()}
  catch{audioState.textContent='Retry sound'}
});
audio.addEventListener('play',updateSound);
audio.addEventListener('pause',updateSound);
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()});

if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting){
        target.classList.add('in');
        observer.unobserve(target);
      }
    }
  },{rootMargin:'0px 0px -5% 0px'});
  document.querySelectorAll('.photo,.bio,.heading,.project,.journey-grid>div,#contact .wrap').forEach(item=>{
    item.classList.add('reveal');
    observer.observe(item);
  });
}
for(const project of document.querySelectorAll('.project')){
  const cover=project.querySelector('.cover');
  project.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||document.documentElement.classList.contains('paused'))return;
    const box=cover.getBoundingClientRect();
    const x=(event.clientX-box.x)/box.width;
    const y=Math.min(1,(event.clientY-box.y)/box.height);
    project.style.setProperty('--rx', (0.5-y)*9+'deg');
    project.style.setProperty('--ry', (x-0.5)*12+'deg');
    project.style.setProperty('--hover-x',x*100+'%');
    project.style.setProperty('--hover-y',y*100+'%');
  });
  project.addEventListener('pointerleave',()=>{
    project.style.removeProperty('--rx');project.style.removeProperty('--ry');
  });
}
