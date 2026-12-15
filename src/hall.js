export const rows = 'ABCDEFGHJK'.split('');
export const columns = 12;
export const shows = ['16:30','19:15','22:00'];
export const films = [
 {title:'After the Signal', tag:'SCI-FI THRILLER', color:'#ffbc85', copy:'A transmission from the dark changes everything.'},
 {title:'The Last Frame', tag:'MYSTERY', color:'#83ded0', copy:'One reel. One missing scene.'}
];
export const seats = rows.flatMap((row,r)=>Array.from({length:columns},(_,j)=>({
 id:row+(j+1), row, number:j+1, r, x:(j-5.5)*.76+(j<6?-.45:.45), y:r*.31, z:-4.5-r*1.13,
 price:r>7?420:r>3?320:240, tier:r>7?'RECLINER':r>3?'PRIME':'CLASSIC',
})));
export const byId = new Map(seats.map(s=>[s.id,s]));
export const seeded = (show) => new Set(show==='0-1' ? ['C2','C3','D8','D9','F5','F6','H9','H10','J11'] : ['B2','C3','G8','G9']);
export const showKey = (film,show)=>film+'-'+show;
