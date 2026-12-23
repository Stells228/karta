// Тема: запомненный выбор, иначе как в системе. Стоит до страницы, чтобы она не мигала.
{const r=document.documentElement,m=matchMedia('(prefers-color-scheme:light)');let s;try{s=localStorage.getItem('karta-theme')}catch{}
if(s==='light'||s==='dark')r.dataset.theme=s;else if(!r.dataset.theme){r.dataset.theme=m.matches?'light':'dark'}}
