// Вымышленные данные вместо сервера: магазин товаров для дома
{
const G=[["Кружка керамическая","Посуда",2900],["Набор тарелок","Посуда",14900],["Френч-пресс","Посуда",8900],["Сковорода 26 см","Посуда",12900],["Плед вязаный","Текстиль",15900],["Комплект полотенец","Текстиль",9900],["Подушка декоративная","Текстиль",6900],["Свеча ароматическая","Декор",4500],["Ваза стеклянная","Декор",7900],["Рамка для фото","Декор",3200],["Лампа настольная","Свет",18900],["Гирлянда тёплая","Свет",5900],["Корзина для хранения","Хранение",7400],["Органайзер","Хранение",4900]];
let r=2026;const rnd=()=>(r=r*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const z=n=>String(n).padStart(2,"0"),iso=d=>`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;
const now=new Date(),stamp=`${iso(now)}T${z(now.getHours())}:${z(now.getMinutes())}:00`,docs=[],buys=[];
for(let i=365;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const day=iso(d),we=[0,5,6].includes(d.getDay()),n=Math.round((we?24:15)*(.75+rnd()*.5)*(1.15-i/1400));
 const list=[];
 for(let k=0;k<n;k++){const hr=10+Math.floor((rnd()+rnd())*5.5+(we?0:1)),t=`${day}T${z(Math.min(hr,21))}:${z(Math.floor(rnd()*60))}:00`;if(t>stamp)continue;
  const ret=rnd()<.015,s=ret?-1:1,lines=Array.from({length:1+Math.floor(rnd()*rnd()*4)},()=>{const g=G[Math.floor(rnd()*rnd()*G.length)],q=rnd()<.2?2:1;return{name:g[0],group:g[1],qty:s*q,price:g[2],disc:0,sum:s*q*g[2]}});
  const sum=lines.reduce((a,l)=>a+l.sum,0),due=!ret&&rnd()<.012?Math.round(sum/2):0;
  list.push({id:`${i}-${k}`,ret,t,lines,checkDisc:0,due,pays:[{method:pick(["Kaspi QR","Kaspi QR","Kaspi QR","Карта","Наличные"]),sum:sum-due}]})}
 docs.push(...list.sort((a,b)=>a.t<b.t?-1:1));
 if(i%14===0)buys.push({id:"b"+i,t:day+"T09:30:00",lines:G.map(g=>({name:g[0],group:g[1],qty:10+Math.floor(rnd()*30),buy:Math.round(g[2]*.56/10)*10,price:g[2]}))})}
const goods=G.map(g=>({name:g[0],group:g[1],price:g[2],barcode:"",qty:Math.floor(rnd()*rnd()*140)}));
const real=window.fetch;
window.fetch=(url,o)=>{const u=String(url),json=x=>Promise.resolve(new Response(JSON.stringify(x)));
 if(u.startsWith("/api/sales"))return json({docs,loadedAt:stamp});
 if(u.startsWith("/api/goods"))return json({goods});
 if(u.startsWith("/api/buys"))return json({docs:buys});
 return real(url,o)};
}
