const key='mochi.web.pet'
export function favorite(){try{return localStorage.getItem(key)}catch{return null}}
export function remember(id:string){try{localStorage.setItem(key,id);return true}catch{return false}}
