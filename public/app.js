'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('vi-VN')+'đ';
const TYPES=['Đồ ăn','Đồ uống','Mua sắm','Đi chợ / Siêu thị','Khác'];
const money=s=>parseInt(String(s).replace(/\D/g,'').slice(0,9))||0;const fin=s=>{s=String(s).replace(/\D/g,'').slice(0,9);return s?(+s).toLocaleString('vi-VN'):''};const cleanTxt=s=>s.replace(/[<>{}\\]/g,'').slice(0,60);

/* Công thức: Phải trả = Tiền món + Ship/đầu người − Giảm/đầu người. Chia theo từng đồng: phần dư 1đ rải cho những người đầu, tổng luôn khớp tuyệt đối. */
const split=(a,n)=>{const b=Math.trunc(a/n),r=a-b*n;return Array.from({length:n},(_,i)=>b+(i<r?1:0))};
const ln=x=>money(x.price)*(parseInt(x.qty)||0);const sub=r=>r.items.reduce((s,x)=>s+ln(x),0);
// Phải trả = tiền món + phí/đầu người − giảm/đầu người. Không ai trả < 0đ: người bị âm thì về 0đ,
// phần giảm dư được chia lại đều cho những người còn lại nên tổng vẫn khớp tuyệt đối với tổng bill.
const calc=b=>{
 const n=b.rows.length,sh=split(b.ship,n),ds=split(b.disc,n);
 const R=b.rows.map((r,i)=>({sub:sub(r),sh:sh[i],pay:sub(r)+sh[i]-ds[i]}));
 for(let k=0;k<n;k++){
  const neg=R.filter(x=>x.pay<0);if(!neg.length)break;
  const def=-neg.reduce((a,x)=>a+x.pay,0);neg.forEach(x=>{x.pay=0});
  const pos=R.filter(x=>x.pay>0);if(!pos.length)break;
  split(def,pos.length).forEach((v,j)=>{pos[j].pay-=v});
 }
 return R.map(x=>({sub:x.sub,sh:x.sh,ds:x.sub+x.sh-x.pay,pay:x.pay}))};
const total=b=>calc(b).reduce((s,x)=>s+x.pay,0);
const readImg=(f,cb)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.8))};im.src=r.result};r.readAsDataURL(f)};


function askC(t,m,ok,fn){const o=document.createElement('div');o.className='ov';o.innerHTML=`<div class="card"><h2>${esc(t)}</h2><p>${esc(m)}</p><div class="sp"><button class="${ok=='Xoá'?'d':''}" id="y">${esc(ok)}</button><button class="g" id="n">Huỷ</button></div></div>`;document.body.appendChild(o);o.querySelector('#n').onclick=()=>o.remove();o.querySelector('#y').onclick=()=>{o.remove();fn()}}

function billImg(b, c, qr, own) {
  const W = 390;
  const SCALE = 2;
  const P = 20;
  const FONT = '14px "Courier New", monospace';
  const BOLD = 'bold 14px "Courier New", monospace';
  const SMALL = '12px "Courier New", monospace';
  const TITLE = 'bold 17px "Courier New", monospace';

  const cv = document.createElement('canvas');
  const x = cv.getContext('2d');

const paper = '#faf9f5';
const ink = '#111111';
const muted = '#32312e';
const line = '#252423';

  const fmtMoney = v => fmt(Math.round(v || 0));

  // Chờ tải QR trước khi dựng ảnh
  const render = im => {
    const wrap = (text, maxWidth, font) => {
      x.font = font;
      const words = String(text || '').split(/\s+/);
      const result = [];
      let current = '';

      for (const word of words) {
        const next = current ? current + ' ' + word : word;

        if (current && x.measureText(next).width > maxWidth) {
          result.push(current);
          current = word;
        } else {
          current = next;
        }
      }

      if (current) result.push(current);
      return result.length ? result : [''];
    };

    // Chuẩn bị nội dung từng người
    const people = b.rows.map((r, i) => {
      const items = [];

      r.items.forEach(item => {
        const qty = parseInt(item.qty) || 0;
        const price = ln(item);
        const name = item.item || 'Món';

        const lines = wrap(
          `${name} × ${qty}  ${fmtMoney(price)}`,
          W - P * 2 - 24,
          FONT
        );

        lines.forEach((line, index) => {
          items.push({
            text: line,
            indent: index === 0 ? 0 : 12
          });
        });
      });

      const breakdown = wrap(
        `Tiền món ${fmtMoney(c[i].sub)} · Ship ${fmtMoney(c[i].sh)} · Giảm ${fmtMoney(c[i].ds)}`,
        W - P * 2 - 24,
        SMALL
      );

      return {
        name: wrap(r.name || `Người ${i + 1}`, 210, BOLD),
        pay: c[i].pay,
        items,
        breakdown
      };
    });

    // Tính chiều cao ảnh theo lượng nội dung
    let H = 82;

    people.forEach(p => {
      H += p.name.length * 19;
      H += p.items.length * 19;
      H += p.breakdown.length * 17;
      H += 17;
    });

    H += 125;

    let qrW = 0;
    let qrH = 0;

    if (im) {
      const ratio = Math.min(145 / im.width, 175 / im.height, 1);
      qrW = im.width * ratio;
      qrH = im.height * ratio;
      H += qrH + 55;
    }

    H += 16;

    cv.width = W * SCALE;
    cv.height = H * SCALE;
    x.scale(SCALE, SCALE);

    // Nền và giấy
    x.fillStyle = '#fff';
    x.fillRect(0, 0, W, H);

    x.fillStyle = paper;
    x.fillRect(0, 0, W, H);

    const center = W / 2;
    let y = 29;

    // Tiêu đề
    x.fillStyle = ink;
    x.font = TITLE;
    x.textAlign = 'center';
    x.fillText(b.name || 'Bill thanh toán', center, y);

    y += 20;

    // Thời gian và người tạo
    x.fillStyle = muted;
    x.font = FONT;
    const dateText = new Date(b.date).toLocaleString('vi-VN');
    x.fillText(`${dateText}, ${own || ''}`, center, y);

    y += 20;

    // Đường phân cách
    const separator = () => {
      x.save();
      x.strokeStyle = line;
      x.lineWidth = 0.8;
      x.setLineDash([2, 3]);
      x.beginPath();
      x.moveTo(P, y);
      x.lineTo(W - P, y);
      x.stroke();
      x.restore();
      y += 17;
    };

    separator();

    // Danh sách từng người
    people.forEach((p, i) => {
      x.textAlign = 'left';
      x.fillStyle = ink;
      x.font = BOLD;

      p.name.forEach((line, k) => {
        x.fillText(line, P, y);
        y += 19;
      });

      // Số tiền người đó phải trả
      x.textAlign = 'right';
      x.font = BOLD;
      x.fillText(fmtMoney(p.pay), W - P, y - 19);

      // Danh sách món và số lượng
      x.textAlign = 'left';
      x.fillStyle = muted;
      x.font = FONT;

      p.items.forEach(item => {
        x.fillText(item.text, P + 20 + item.indent, y);
        y += 19;
      });

      // Chi tiết tiền món, ship và giảm giá của người đó
      x.fillStyle = muted;
      x.font = SMALL;

      p.breakdown.forEach(line => {
        x.fillText(line, P + 20, y);
        y += 17;
      });

      y += 5;
    });

    separator();

    // Phí giao hàng và giảm giá
    const summaryLine = (label, value, negative = false) => {
      x.font = FONT;
      x.fillStyle = ink;
      x.textAlign = 'left';
      x.fillText(label, P, y);

      x.textAlign = 'right';
      x.fillText(
        `${negative ? '−' : ''}${fmtMoney(value)}`,
        W - P,
        y
      );

      y += 23;
    };

    summaryLine('Phí giao hàng, dịch vụ', b.ship);
    summaryLine('Giảm giá (chia đều)', b.disc, true);

    separator();

    // Tổng tiền
    x.fillStyle = ink;
    x.font = 'bold 17px "Courier New", monospace';
    x.textAlign = 'left';
    x.fillText('Tổng', P, y);

    x.textAlign = 'right';
    x.fillText(fmtMoney(total(b)), W - P, y);

    y += 24;

    // QR thanh toán
    if (im) {
      y += 5;

      x.drawImage(
        im,
        (W - qrW) / 2,
        y,
        qrW,
        qrH
      );

      y += qrH + 12;

      x.font = FONT;
      x.fillStyle = muted;
      x.textAlign = 'center';
      x.fillText('Quét mã để chuyển khoản', center, y);

      y += 20;
    }

    // Mép giấy răng cưa
    x.fillStyle = '#fff';

    for (let px = 0; px < W; px += 12) {
      x.beginPath();
      x.moveTo(px, H - 9);
      x.lineTo(px + 6, H);
      x.lineTo(px + 12, H - 9);
      x.closePath();
      x.fill();
    }

    // Hiển thị ảnh và chức năng sao chép
    const url = cv.toDataURL('image/png');
const o = document.createElement('div');
o.className = 'ov';

o.innerHTML = `
  <img
    src="${url}"
    alt="Bill"
    style="
      width:auto;
      height:auto;
      max-width:calc(100vw - 32px);
      max-height:calc(100dvh - 145px);
      object-fit:contain;
      border-radius:3px;
      margin:0 auto 12px;
    "
  >

  <div class="sp" style="justify-content:center">
    <button id="ic">Sao chép ảnh</button>
  </div>

  <p style="color:#fff;text-align:center;font-size:13px">
    Hoặc nhấn giữ ảnh (điện thoại) / chuột phải (máy tính)
    để lưu ảnh.
  </p>
`;

document.body.appendChild(o);

// Bấm bên ngoài ảnh và nút sao chép để đóng
o.addEventListener('click', e => {
  if (e.target === o) {
    o.remove();
  }
});

// Sao chép ảnh với độ phân giải gốc
o.querySelector('#ic').onclick = () => {
  cv.toBlob(async blob => {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);

      o.querySelector('#ic').textContent = 'Đã sao chép ảnh';
    } catch (e) {
      o.querySelector('#ic').textContent =
        'Không copy được – nhấn giữ ảnh';
    }
  }, 'image/png');
  };
  };

  if (!qr) {
    render(null);
    return;
  }

  const im = new Image();

  im.onload = () => render(im);
  im.onerror = () => render(null);
  im.src = qr;
}

function _i(r,rows){return rows.indexOf(r)}

/* ===== API & trạng thái ===== */
const IC={scan:'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',edit:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',shield:'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',plus:'M12 5v14M5 12h14',check:'M5 12.5l4.5 4.5L19 7.5',x:'M6 6l12 12M18 6L6 18',up:'M12 16V4M7 9l5-5 5 5M4 20h16',copy:'M9 9h10v11H9zM5 15V4h10',img:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',bk:'M15 6l-6 6 6 6',out:'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',al:'M12 8v5M12 16h.01M10.3 4l-8 14a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0z',trash:'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',sub:'M6 4v8a2 2 0 0 0 2 2h11M15 10l4 4-4 4'};
const ic=(n,z)=>`<svg class="i" viewBox="0 0 24 24"${z?` style="width:${z}px;height:${z}px"`:''}><path d="${IC[n]}"/></svg>`;
const AVC=[['#dbe4ff','#1c3aa9'],['#d9f0e3','#12683f'],['#fde5d2','#8a4210'],['#eadcf7','#5b2a8c'],['#fbe3ec','#9b2250'],['#e3e8ee','#374556']];
const av=(i,t)=>`<span class="av" style="background:${AVC[i%6][0]};color:${AVC[i%6][1]}">${t||i+1}</span>`;
const logo=(z=26,inv)=>`<svg width="${z}" height="${z}" viewBox="0 0 26 26"><rect x="1" y="1" width="24" height="24" rx="6" fill="${inv?'var(--on)':'var(--ac)'}"/><path d="M13 6v14" stroke="${inv?'var(--ac)':'var(--on)'}" stroke-width="2" stroke-dasharray="2.4 2"/><path d="M7.5 10.5h3M7.5 14h3M15.5 10.5h3M15.5 14h3" stroke="${inv?'var(--ac)':'var(--on)'}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const WM='<svg class="wm" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="1" width="24" height="24" rx="6"/><path d="M13 3v20" stroke-dasharray="2.4 2"/><path d="M6.5 9.5h4M6.5 13.5h4M15.5 9.5h4M15.5 13.5h4" stroke-linecap="round"/></svg>';
const FT='<footer class="ft">©Copyright by Vulh</footer>';
const hd=(t,r='')=>`<div class="hd"><h1>${t}</h1>${r}</div>`;
const stepsH=n=>`<div class="steps"><span class="${n==1?'on':''}"><i>1</i>Tải ảnh</span><span class="${n==2?'on':''}"><i>2</i>Kiểm tra và gán món</span><span><i>3</i>Hoàn tất</span></div>`;
const rcpt=(title,sub,ps,fee,disc,tot,qr)=>`<div class="rc"><h3>${esc(title)}</h3><div class="c">${esc(sub)}</div><hr>${ps.map((p,i)=>`<div class="r2"><span>${i+1}. ${esc(p.n)}</span><b>${fmt(p.p)}</b></div><div class="m">${esc(p.it)}</div>`).join('')}<hr><div class="r2"><span>Phí giao hàng, dịch vụ</span><b>${fmt(fee)}</b></div><div class="r2"><span>Giảm giá (chia đều)</span><b>−${fmt(disc)}</b></div><hr><div class="r2 t"><span>Tổng</span><b>${fmt(tot)}</b></div>${qr?`<img class="rq" src="${qr}" alt="QR thanh toán"><div class="c">Quét mã để chuyển khoản</div>`:''}</div>`;
const api=async(p,o={})=>{
 const r=await fetch('/api'+p,{method:o.method||'GET',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Requested-With':'chiabill'},body:o.body!==undefined?JSON.stringify(o.body):undefined});
 let d=null;try{d=await r.json()}catch(e){}
 if(!r.ok){const e=new Error((d&&d.error)||('Lỗi '+r.status));e.status=r.status;throw e}
 return d};
let me=null,tab='scan',draft=null,openId=null,detail=null,range=30,msg='',fu='',B=[],PPL=null;
const isAdmin=()=>me&&me.role=='admin';
const showErr=m=>{const v=$('#v');if(v)v.insertAdjacentHTML('afterbegin','<div class="al er">'+esc(m)+'</div>')};
const safe=fn=>async(...a)=>{try{await fn(...a)}catch(e){if(e.status==401){me=null;render()}else showErr(e.message)}};
const openBill=safe(async id=>{detail=await api('/bills/'+id);openId=id;render()});
const closeDetail=()=>{openId=null;detail=null;render()};

/* ===== Xác thực & hồ sơ (giao diện dùng chung) ===== */
const LSX={g:k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},s:(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}};
const AU={mode:'login',ident:'',token:'',msg:'',ok:false};
const goAu=(mode,msg='',ok=false)=>{AU.mode=mode;AU.msg=msg;AU.ok=ok;render()};
const passOk=p=>p.length>=6&&p.length<=18;
const mailOk=e=>e.length<=100&&/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
function authView(){
 const m=AU.mode,box=t=>`<div class="au"><div class="l">${WM}<div class="bc">${logo(64,1)}<h2 class="bt">ChiaBill</h2><p>Chia tiền bill nhóm, rõ ràng đến từng đồng.</p><div class="bf"><span>${ic('scan')}Chụp bill, tự đọc món và giá</span><span>${ic('check')}Chia phí và giảm giá chính xác</span><span>${ic('img')}Xuất ảnh bill kèm QR gửi nhóm</span></div></div></div><div class="r"><div class="af"><div class="bm">${logo()}ChiaBill</div><h1>${t}</h1>`;
 const note=`<p class="${AU.ok?'ok':'bad'}" id="e">${esc(AU.msg)}</p>`;
 const fld=(id,l,t='text',ml=30,ac='off',v='')=>`<div class="fd"><label>${l}</label><input id="${id}" type="${t}" maxlength="${ml}" autocomplete="${ac}" value="${esc(v)}"></div>`;
 const lk=(id,t)=>`<button class="lk" id="${id}">${t}</button>`;
 const mu=t=>`<p class="mu" style="font-size:12px;margin-top:0">${t}</p>`;
 let h;
 if(m=='login')h=box('Đăng nhập')+fld('u','Tên đăng nhập','text',30,'username',LSX.g('cb_user'))+fld('p','Mật khẩu','password',72,'current-password')+`<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--tx)"><input type="checkbox" id="rm" style="width:20px;min-height:20px" checked>Ghi nhớ đăng nhập</label>${note}<button id="go">Đăng nhập</button><div class="sp">${lk('fg','Quên mật khẩu?')}${lk('rg','Đăng ký tài khoản')}</div>${AUTHB.hint||''}</div>`;
 else if(m=='reg')h=box('Đăng ký')+fld('u','Tên đăng nhập (3–30 ký tự: a-z, 0-9, _ .)')+fld('em','Email (để khôi phục mật khẩu)','email',100,'email')+fld('p','Mật khẩu (6–18 ký tự)','password',18,'new-password')+fld('p2','Nhập lại mật khẩu','password',18,'new-password')+`${note}<button id="go">Đăng ký</button><div class="sp">${lk('bl','← Quay lại đăng nhập')}</div></div>`;
 else if(m=='f1')h=box('Quên mật khẩu')+mu('Nhập tên đăng nhập hoặc email đã đăng ký. Hệ thống sẽ gửi mã 6 ký tự về email.')+fld('ident','Tên đăng nhập hoặc email','text',100)+`${note}<button id="go">Gửi mã về email</button><div class="sp">${lk('bl','← Quay lại đăng nhập')}</div></div>`;
 else if(m=='f2')h=box('Nhập mã xác minh')+mu('Nhập mã 6 ký tự vừa gửi về email (hiệu lực 15 phút).')+(AUTHB.mailBox?AUTHB.mailBox():'')+fld('code','Mã xác minh','text',6,'one-time-code')+`${note}<button id="go">Xác minh</button><div class="sp">${lk('rs','Gửi lại mã')}${lk('bl','← Quay lại đăng nhập')}</div></div>`;
 else h=box('Đặt mật khẩu mới')+mu('Mã đúng rồi. Hãy đặt mật khẩu mới để tiếp tục.')+fld('p','Mật khẩu mới (6–18 ký tự)','password',18,'new-password')+fld('p2','Nhập lại mật khẩu mới','password',18,'new-password')+`${note}<button id="go">Đổi mật khẩu</button></div>`;
 $('#app').innerHTML=h+FT+'</div></div>';
 const V=id=>$('#'+id).value,er=t=>{const e=$('#e');e.className='bad';e.textContent=t};
 const run=fn=>async()=>{try{await fn()}catch(e){er(e.message)}};
 document.querySelectorAll('#app input').forEach(i=>i.onkeydown=e=>{if(e.key=='Enter'&&$('#go'))$('#go').click()});
 if($('#bl'))$('#bl').onclick=()=>goAu('login');
 if($('#fg'))$('#fg').onclick=()=>goAu('f1');
 if($('#rg'))$('#rg').onclick=()=>goAu('reg');
 if($('#code'))$('#code').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)};
 if($('#rs'))$('#rs').onclick=run(async()=>{await AUTHB.forgot(AU.ident);goAu('f2','Đã gửi lại mã (nếu chưa quá 1 lần/phút).',true)});
 const go={
  login:async()=>{const u=V('u').trim(),rm=$('#rm').checked;if(!u||!V('p'))return er('Nhập tên đăng nhập và mật khẩu');await AUTHB.login(u,V('p'),rm);LSX.s('cb_user',rm?u.toLowerCase():'');AU.msg='';await AUTHB.after()},
  reg:async()=>{const u=V('u').trim(),e=V('em').trim(),p=V('p');if(!/^[A-Za-z0-9_.]{3,30}$/.test(u))return er('Tên đăng nhập 3–30 ký tự: chữ, số, _ .');if(!mailOk(e))return er('Email không hợp lệ');if(!passOk(p))return er('Mật khẩu phải từ 6 đến 18 ký tự');if(p!==V('p2'))return er('Mật khẩu nhập lại không khớp');await AUTHB.register(u,e,p);await AUTHB.after()},
  f1:async()=>{const i=V('ident').trim();if(!i)return er('Nhập tên đăng nhập hoặc email');AU.ident=i;await AUTHB.forgot(i);goAu('f2','Nếu tài khoản tồn tại và có email, mã 6 ký tự đã được gửi. Kiểm tra cả hộp thư rác.',true)},
  f2:async()=>{const c=V('code');if(c.length!=6)return er('Mã gồm 6 ký tự');AU.token=await AUTHB.verify(AU.ident,c);goAu('f3','Xác minh thành công.',true)},
  f3:async()=>{const p=V('p');if(!passOk(p))return er('Mật khẩu phải từ 6 đến 18 ký tự');if(p!==V('p2'))return er('Mật khẩu nhập lại không khớp');await AUTHB.reset(AU.token,p);AU.token='';goAu('login','Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.',true)}
 }[m];
 $('#go').onclick=run(go);
}
function vProf(){
 const P=AUTHB.profile();
 $('#v').innerHTML=`${hd('Hồ sơ')}<div class="card"><h2>Tài khoản</h2><p>Tên đăng nhập: <b>${esc(P.username)}</b></p><p>Quyền: <b>${P.role=='admin'?'Quản trị viên':'Thành viên'}</b></p><p>Email xác thực: <b>${P.email?esc(P.email):'<span class="bad">chưa có – cần thêm để dùng chức năng quên mật khẩu</span>'}</b></p></div>
 <div class="card"><h2>Đổi email xác thực</h2><div class="grid"><div><label>Email mới</label><input id="ne" type="email" maxlength="100" autocomplete="off"></div><div><label>Mật khẩu hiện tại (để xác nhận)</label><input id="ep" type="password" maxlength="72" autocomplete="current-password"></div></div><div class="err" id="e1"></div><button id="se">Lưu email</button></div>
 <div class="card"><h2>Đổi mật khẩu</h2><div class="grid"><div><label>Mật khẩu cũ</label><input id="op" type="password" maxlength="72" autocomplete="current-password"></div><div><label>Mật khẩu mới (6–18)</label><input id="np" type="password" maxlength="18" autocomplete="new-password"></div><div><label>Nhập lại mật khẩu mới</label><input id="np2" type="password" maxlength="18" autocomplete="new-password"></div></div><div class="err" id="e2"></div><button id="sp">Đổi mật khẩu</button><p class="mu" style="font-size:12px">Sau khi đổi, bạn sẽ được đưa về trang đăng nhập.</p></div><div><button class="d out">${ic('out')}Đăng xuất</button></div>`;
 const say=(id,t,ok)=>{const e=$('#'+id);e.className='err '+(ok?'ok':'bad');e.textContent=t};
 $('#se').onclick=async()=>{const e=$('#ne').value.trim().toLowerCase();if(!mailOk(e))return say('e1','Email không hợp lệ');if(!$('#ep').value)return say('e1','Nhập mật khẩu hiện tại');
  try{await AUTHB.changeEmail(e,$('#ep').value);vProf();say('e1','Đã cập nhật email xác thực.',true)}catch(x){say('e1',x.message)}};
 $('#sp').onclick=async()=>{const o=$('#op').value,n=$('#np').value;if(!o)return say('e2','Nhập mật khẩu cũ');if(!passOk(n))return say('e2','Mật khẩu mới phải từ 6 đến 18 ký tự');if(n!==$('#np2').value)return say('e2','Mật khẩu nhập lại không khớp');
  try{await AUTHB.changePass(o,n);AUTHB.afterPass();goAu('login','Đổi mật khẩu thành công, hãy đăng nhập lại.',true)}catch(x){say('e2',x.message)}};
}

const AUTHB={
 login:async(u,p,remember)=>{await api('/login',{method:'POST',body:{username:u,password:p,remember}})},
 register:async(u,email,p)=>{await api('/register',{method:'POST',body:{username:u,email,password:p}})},
 forgot:i=>api('/forgot',{method:'POST',body:{identifier:i}}),
 verify:async(i,code)=>(await api('/forgot/verify',{method:'POST',body:{identifier:i,code}})).token,
 reset:(token,p)=>api('/forgot/reset',{method:'POST',body:{token,password:p}}),
 after:async()=>{me=await api('/me');tab='scan';render()},
 profile:()=>me,
 changeEmail:async(email,password)=>{const r=await api('/me/email',{method:'PUT',body:{email,password}});me.email=r.email},
 changePass:(oldPassword,newPassword)=>api('/me/password',{method:'PUT',body:{oldPassword,newPassword}}),
 afterPass:()=>{me=null;SC=null;draft=null;PPL=null;openId=null;detail=null;tab='new'}
};

const logout=safe(async()=>{await api('/logout',{method:'POST'});AU.mode='login';AU.msg='';me=null;draft=null;SC=null;PPL=null;openId=null;detail=null;tab='scan';render()});
function render(){
 if(!me)return authView();
 const T=[['scan','scan','Quét bill'],['new','edit','Nhập tay'],['hist','list','Lịch sử'],['stat','chart','Thống kê'],['prof','user','Hồ sơ']].concat(isAdmin()?[['all','shield','Quản trị']]:[]);
 const nb=(c,[k,i,l])=>`<button class="${c} ${tab==k?'on':''}" data-t="${k}">${ic(i)}<span>${l}</span></button>`;
 const warn=me.email?'':`<div class="al wn">${ic('al')}<div>Tài khoản chưa có email xác thực nên không dùng được chức năng quên mật khẩu. <button class="lk" id="ge">Cập nhật ngay</button></div></div>`;
 $('#app').innerHTML=`<div class="shell"><aside class="side"><div class="brand">${logo()}ChiaBill</div>${T.map(t=>nb('nv',t)).join('')}<div class="me">${av(0,esc((me.username[0]||'?').toUpperCase()))}<div>${esc(me.username)}<small>${isAdmin()?'Quản trị viên':'Thành viên'}</small></div><button class="g s out" title="Đăng xuất" aria-label="Đăng xuất">${ic('out')}</button></div></aside><div><div class="top">${logo()}<span class="sp1">ChiaBill</span><button class="g s out" aria-label="Đăng xuất">${ic('out')}</button></div><main class="main">${warn}<div id="v"></div>${FT}</main></div></div><nav class="tabbar" style="--tn:${T.length}">${T.map(t=>nb('',t)).join('')}</nav>`;
 $('#app').onclick=e=>{if(e.target.closest('.out'))logout()};
 document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;openId=null;detail=null;if(SC&&SC.editId)SC=null;if(draft&&draft.editId)draft=null;render()});
 {const g=$('#ge');if(g)g.onclick=()=>{tab='prof';render()}}
 Promise.resolve(({new:vNew,hist:vHist,stat:vStat,all:vAll,prof:vProf,scan:vScan})[tab]()).catch(e=>{if(e.status==401){me=null;render()}else $('#v').innerHTML='<div class="al er">'+esc(e.message)+'</div>'});
}

/* ===== Quét bill bằng AI → gán món → chia ===== */
let SC=null;
const compress=(f,cb)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.8))};im.onerror=()=>cb(null);im.src=r.result};r.onerror=()=>cb(null);r.readAsDataURL(f)};
/*SCANLOGIC*/
const mkUnits=items=>{const u=[];items.forEach((it,k)=>split(it.total,Math.max(1,it.qty)).forEach(p=>u.push({name:it.name,price:p,att:!!it.att&&k>0&&u.length>0})));return u};
// Món 'kèm' (topping/món thêm) đi theo người của món chính ngay phía trên; chỉ món chính mới được gán người
function syncWho(){const n=SC.names.length,old=SC.who||[];SC.units=mkUnits(SC.items);let m=0,par=-1;
 SC.units.forEach((u,i)=>{if(u.att&&par>=0){u.who=SC.units[par].who}else{u.who=(old[i]||[]).filter(x=>x<n);if(!u.who.length)u.who=[m%n];m++;par=i}});
 SC.who=SC.units.map(u=>u.who)}
function buildRows(){
 const rows=[];
 for(let p=0;p<SC.names.length;p++){
  const m=new Map(),add=(item,price)=>{const k=item+'|'+price;if(!m.has(k))m.set(k,{item,qty:0,price});m.get(k).qty++};
  SC.units.forEach(u=>{const k=u.who.length,i=u.who.indexOf(p);if(i<0)return;if(k==1)add(u.name,u.price);else{const part=split(u.price,k)[i];if(part>0)add(u.name+' (chia '+k+')',part)}});
  const items=[...m.values()].filter(x=>x.price>0);
  if(items.length)rows.push({name:SC.names[p]||('Người '+(p+1)),items});
 }
 return rows}
/*END*/
// Sửa lại bill quét: mở thẳng form sau khi quét (danh sách món + gán người) với dữ liệu đã lưu
function startScanEdit(b){
 const sc=b.scan;
 SC={step:2,editId:b.id,type:b.type,name:b.name,n:sc.names.length,imgs:[],qr:b.qr||'',msg:'',busy:false,quota:{used:0,limit:5,unlimited:false,enabled:true},
  items:sc.items.map(x=>({name:x.name,qty:x.qty,total:x.total,att:!!x.att})),fee:b.ship,disc:b.disc,shown:sc.shown??null,
  names:sc.names.slice(),who:sc.who.map(w=>w.slice()),paidByName:Object.fromEntries(b.rows.map((r,i)=>[r.name,!!b.paid[i]]))};
 syncWho();tab='scan';openId=null;detail=null;render();
}
async function vScan(){
 if(openId&&detail)return vDetail();
 if(!SC)SC={step:1,type:TYPES[0],name:'',n:2,imgs:[],qr:me.qr||'',msg:'',busy:false,quota:null};
 if(!SC.quota){try{SC.quota=await api('/scan/quota')}catch(e){SC.quota={used:0,limit:5,unlimited:false,enabled:true}}}
 SC.step==1?scan1():scan2();
}
function scan1(){
 const S=SC,q=S.quota,left=q.unlimited?'không giới hạn':Math.max(0,q.limit-q.used)+'/'+q.limit;
 $('#v').innerHTML=`${hd('Quét bill để chia')}${stepsH(1)}<div class="card"><p class="mu">Chụp phần tóm tắt đơn hàng và phần tổng tiền, không cần chụp địa chỉ hay số điện thoại. Hôm nay còn <b>${left}</b> lượt quét.${q.enabled===false?' <span class="bad">Server chưa bật tính năng quét.</span>':''}</p>
 <div class="grid" style="margin-top:18px"><div><label>Loại đơn</label><select id="ty">${TYPES.map(t=>`<option ${t==S.type?'selected':''}>${t}</option>`).join('')}</select></div><div><label>Số người</label><input id="n" inputmode="numeric" maxlength="2" value="${S.n}"></div><div><label>Tên bill (không bắt buộc)</label><input id="nm" maxlength="60" placeholder="Ví dụ: Cơm trưa" value="${esc(S.name)}"></div></div>
 <div style="margin-top:22px"><label>Ảnh bill (tối đa 4 ảnh, tính 1 lượt quét)</label><label class="drop" for="fi">${ic('up')}<b>Chọn ảnh chụp bill</b><span>Có thể chọn nhiều ảnh cùng lúc</span></label><input type="file" id="fi" accept="image/*" multiple hidden>${S.imgs.length?`<div class="thumbs">${S.imgs.map((u,i)=>`<span class="th"><img src="${u}" alt="Ảnh bill ${i+1}"><button class="g" data-r="${i}" aria-label="Bỏ ảnh">${ic('x',14)}</button></span>`).join('')}</div>`:''}</div>
 <div class="qrrow">${S.qr?`<img class="qr" src="${S.qr}" alt="QR">`:`<div class="qr ph">${ic('scan')}</div>`}<div class="sp1"><b>QR chuyển khoản của chủ bill</b><span class="mu">${S.qr?'Dùng cho các bill tiếp theo.':'Chưa có QR, hãy tải lên.'}</span></div><label class="btn g s" for="f">${S.qr?'Đổi QR':'Tải QR'}</label><input type="file" id="f" hidden accept="image/png,image/jpeg,image/webp"></div>
 <div class="err" id="er">${esc(S.msg)}</div><button id="rd" ${S.busy?'disabled':''}>${S.busy?'Đang đọc bill…':'Đọc bill'}</button></div>`;
 const sy=()=>{S.type=$('#ty').value;S.name=cleanTxt($('#nm').value);S.n=parseInt($('#n').value)||0};
 $('#n').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,2)};
 $('#nm').oninput=e=>{e.target.value=cleanTxt(e.target.value)};
 $('#fi').onchange=async e=>{sy();S.msg='';for(const f of [...e.target.files]){if(S.imgs.length>=4)break;const u=await new Promise(r=>compress(f,r));if(u)S.imgs.push(u)}render()};
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{sy();S.imgs.splice(+b.dataset.r,1);render()});
 $('#f').onchange=e=>{const f=e.target.files[0];if(!f)return;sy();readImg(f,safe(async u=>{await api('/me/qr',{method:'PUT',body:{qr:u}});me.qr=u;S.qr=u;render()}))};
 $('#rd').onclick=async()=>{sy();const er=t=>{$('#er').textContent=t};
  if(S.n<1||S.n>50)return er('Số người phải là số nguyên từ 1 đến 50');if(!S.imgs.length)return er('Hãy chọn ít nhất 1 ảnh bill');if(!S.qr)return er('Hãy tải ảnh QR chuyển khoản');
  S.busy=true;S.msg='';$('#rd').disabled=true;$('#rd').textContent='Đang đọc bill… (khoảng 10–20 giây)';
  try{const r=await api('/scan',{method:'POST',body:{images:S.imgs}});
   S.verified=r.verified;S.items=r.items;S.fee=r.fee;S.disc=r.disc;S.shown=r.totalShown;S.quota=r.quota;S.names=Array.from({length:S.n},(_,i)=>'Người '+(i+1));S.who=[];syncWho();S.step=2}
  catch(e){if(e.status==401){me=null;S.busy=false;return render()}S.msg=e.message;S.quota=null}
  S.busy=false;render()};
}
function scan2(){
 const S=SC;
 const eb=S.editId?`<div class="card"><div class="grid"><div><label>Loại đơn</label><select id="et">${TYPES.map(t=>`<option ${t==S.type?'selected':''}>${t}</option>`).join('')}</select></div><div><label>Tên bill</label><input id="en" maxlength="60" value="${esc(S.name)}"></div><div><label>Đổi QR (không bắt buộc)</label><input type="file" id="eq" accept="image/png,image/jpeg,image/webp"></div>${S.qr?`<div><label>QR hiện tại</label><img class="qr" src="${S.qr}" alt="QR"></div>`:''}</div></div>`:'';
 $('#v').innerHTML=`${hd(S.editId?'Sửa bill':'Kiểm tra và gán món',`<button class="g s" id="bk2">${ic('bk')}${S.editId?'Huỷ sửa':'Làm lại'}</button>`)}${S.editId?'':stepsH(2)}${eb}<div id="ck"></div>
 <div class="two"><div class="card"><h2>Tên người</h2><div class="names" style="margin-top:10px">${S.names.map((x,i)=>`<label class="pn">${av(i)}<input data-pn="${i}" maxlength="40" value="${esc(x)}" aria-label="Tên người ${i+1}"></label>`).join('')}</div>
 <h2 class="h2s">Món đọc được</h2><div class="sl hdr"><span>Món</span><span>SL</span><span>Tiền dòng (đ)</span><span>Kèm</span><span></span></div><div id="its"></div><button class="g s" id="ai">${ic('plus')}Thêm món</button>
 <div class="grid2"><div><label>Tổng phí (ship, dịch vụ…)</label><input id="fe" inputmode="numeric" maxlength="11" value="${fin(S.fee)}"></div><div><label>Tổng giảm giá</label><input id="dc" inputmode="numeric" maxlength="11" value="${fin(S.disc)}"></div></div>
 <h2 class="h2s">Gán món cho người</h2><p class="mu small">Chạm số để chọn người ăn, chọn nhiều người thì món được chia đều. Món thêm hay topping (cơm thêm, ốp la…): bấm nút kèm ở danh sách món để tính cho cùng người với món phía trên.</p><div id="un"></div></div>
 <div class="stk"><div id="rs"></div><div class="err" id="er"></div><button class="full" id="sv2">${S.editId?'Lưu thay đổi':'Lưu và tạo ảnh bill'}</button></div></div>`;
 const paintIts=()=>{$('#its').innerHTML=S.items.map((x,k)=>`<div class="sl"><input data-k="${k}" data-f="name" value="${esc(x.name)}" aria-label="Tên món"><input data-k="${k}" data-f="qty" inputmode="numeric" maxlength="2" value="${x.qty}" aria-label="Số lượng"><input data-k="${k}" data-f="total" inputmode="numeric" maxlength="11" value="${fin(x.total)}" aria-label="Tiền dòng"><button class="chip ${x.att&&k>0?'on':''}" data-at="${k}" title="Món thêm hoặc topping: gắn vào món phía trên" aria-label="Gắn vào món phía trên" ${k?'':'disabled'}>${ic('sub',16)}</button><button class="g" data-dx="${k}" title="Xoá món" aria-label="Xoá món">${ic('trash',16)}</button></div>`).join('')};
 const paintCk=()=>{const sum=S.items.reduce((a,x)=>a+x.total,0),t=sum+S.fee-S.disc;$('#ck').innerHTML=S.shown==null?`<div class="al">${ic('al')}<div>Không thấy dòng “Tổng cộng” trong ảnh. Tổng tính được <b>${fmt(t)}</b>, hãy tự đối chiếu với bill.</div></div>`:t===S.shown?`<div class="al ok">${ic('check')}<div><b>Khớp với bill.</b> Tổng ${fmt(t)} giống dòng “Tổng cộng” trên ảnh.</div></div>`:`<div class="al wn">${ic('al')}<div><b>Chưa khớp với bill.</b> Tính được ${fmt(t)}, ảnh ghi ${fmt(S.shown)} (lệch ${fmt(Math.abs(t-S.shown))}). ${S.verified===false?'AI đã thử đọc lại nhưng vẫn lệch, hoặc model kiểm tra đã hết lượt hôm nay. ':''}Hãy đối chiếu với ảnh bill rồi sửa món, phí hoặc giảm giá.</div></div>`};
 const paintUn=()=>{$('#un').innerHTML=S.units.map((u,i)=>u.att?`<div class="it att"><span class="mu">${ic('sub',14)} ${esc(u.name)}, ${fmt(u.price)} (kèm món phía trên)</span></div>`:`<div class="it"><div class="l"><span>${esc(u.name)}</span><b class="amt">${fmt(u.price)}</b></div><div class="chs">${S.names.map((nm,p)=>`<button class="chip ${u.who.includes(p)?'on':''}" style="--c:${AVC[p%6][0]};--f:${AVC[p%6][1]}" data-u="${i}" data-p="${p}" title="${esc(nm)}" aria-label="${esc(nm||('Người '+(p+1)))}">${p+1}</button>`).join('')}</div></div>`).join('')};
 const paintRs=()=>{const rows=buildRows();if(!rows.length){$('#rs').innerHTML='<div class="al er">Chưa gán món cho ai.</div>';return}
  const b={ship:S.fee,disc:S.disc,rows},c=calc(b),none=S.names.filter((_,p)=>!S.units.some(u=>u.who.includes(p)));
  $('#rs').innerHTML=(none.length?`<div class="al">${ic('al')}<div>Chưa gán món (bị bỏ qua): ${esc(none.join(', '))}</div></div>`:'')+rcpt(S.name||('Đơn '+S.type.toLowerCase()),'Chia cho '+rows.length+' người',rows.map((r,i)=>({n:r.name,it:r.items.map(x=>x.item+(x.qty>1?' ×'+x.qty:'')).join(', '),p:c[i].pay})),S.fee,S.disc,total(b),null)};
 const refresh=()=>{syncWho();paintUn();paintRs();paintCk()};
 paintIts();refresh();
 $('#its').oninput=e=>{const t=e.target,k=+t.dataset.k,f=t.dataset.f;if(f=='name'){t.value=cleanTxt(t.value);S.items[k].name=t.value}else if(f=='qty'){t.value=t.value.replace(/\D/g,'').slice(0,2);S.items[k].qty=Math.max(1,parseInt(t.value)||1)}else{t.value=fin(t.value);S.items[k].total=money(t.value)}refresh()};
 $('#its').onclick=e=>{const a=e.target.closest('[data-at]');if(a){if(!a.disabled){const k=+a.dataset.at;S.items[k].att=!S.items[k].att;paintIts();refresh()}return}const b=e.target.closest('[data-dx]');if(!b||S.items.length<2)return;S.items.splice(+b.dataset.dx,1);S.who=[];paintIts();refresh()};
 $('#ai').onclick=()=>{S.items.push({name:'Món mới',qty:1,total:0});paintIts();refresh()};
 $('#fe').oninput=e=>{e.target.value=fin(e.target.value);S.fee=money(e.target.value);paintRs();paintCk()};
 $('#dc').oninput=e=>{e.target.value=fin(e.target.value);S.disc=money(e.target.value);paintRs();paintCk()};
 document.querySelectorAll('[data-pn]').forEach(i=>i.oninput=()=>{i.value=cleanTxt(i.value).slice(0,40);S.names[+i.dataset.pn]=i.value;paintUn();paintRs()});
 $('#un').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;const u=S.units[+b.dataset.u],p=+b.dataset.p,i=u.who.indexOf(p);if(i>=0){if(u.who.length>1)u.who.splice(i,1)}else{u.who.push(p);u.who.sort((a,b)=>a-b)}paintUn();paintRs()};
 $('#bk2').onclick=()=>{if(S.editId){SC=null;tab='hist';render();return}S.step=1;S.quota=null;render()};
 if(S.editId){$('#et').onchange=e=>{S.type=e.target.value};$('#en').oninput=e=>{e.target.value=cleanTxt(e.target.value);S.name=e.target.value};
  $('#eq').onchange=e=>{const f=e.target.files[0];if(!f)return;readImg(f,safe(async u=>{await api('/me/qr',{method:'PUT',body:{qr:u}});me.qr=u;S.qr=u;render()}))}}
 const doSave=safe(async()=>{const rows=buildRows(),er=t=>{$('#er').textContent=t};
  if(!rows.length)return er('Chưa gán món cho ai');if(S.items.some(x=>!x.name.trim()))return er('Có món chưa có tên');
  const body={type:S.type,name:S.name||('Đơn '+S.type),ship:S.fee,disc:S.disc,qr:S.qr||'',rows:rows.map((r,i)=>({name:cleanTxt(r.name).slice(0,40).trim()||('Người '+(i+1)),items:r.items.map(x=>({item:cleanTxt(x.item),qty:x.qty,price:x.price}))})),
   scan:{items:S.items.map(x=>({name:x.name,qty:x.qty,total:x.total,att:!!x.att})),names:S.names.slice(),who:S.who,shown:S.shown??null}};
  let b;try{if(S.editId){body.paid=body.rows.map(r=>!!(S.paidByName||{})[r.name]);b=await api('/bills/'+S.editId,{method:'PUT',body});tab='hist'}else b=await api('/bills',{method:'POST',body})}catch(x){if(x.status==401)throw x;return er(x.message)}
  SC=null;PPL=null;detail=b;openId=b.id;render()});
 $('#sv2').onclick=()=>{const t=S.items.reduce((a,x)=>a+x.total,0)+S.fee-S.disc;
  if(S.shown!=null&&t!==S.shown)askC('Tổng chưa khớp bill','Tổng tính được '+fmt(t)+' khác tổng trên ảnh '+fmt(S.shown)+' (lệch '+fmt(Math.abs(t-S.shown))+'). Hãy sửa lại cho khớp, hoặc chọn “Vẫn lưu” nếu bạn đã tự kiểm tra.','Vẫn lưu',doSave);
  else doSave()};
}

async function vNew(){
 const v=$('#v');if(openId&&detail)return vDetail();
 if(!PPL){try{PPL=await api('/people')}catch(e){PPL=[]}}
 if(!draft)draft={step:1,type:TYPES[0],name:'',n:8,ship:'',disc:'',qr:me.qr||'',rows:null};
 const d=draft;
 if(d.step==1){
  v.innerHTML=`<div class="card"><h2>${d.editId?'Sửa bill':'Tạo bill mới'}</h2><div class="grid"><div><label>Loại đơn</label><select id="ty">${TYPES.map(t=>`<option ${t==d.type?'selected':''}>${t}</option>`).join('')}</select></div><div><label>Số người</label><input id="n" inputmode="numeric" maxlength="2" value="${d.n}"></div><div><label>Tên bill</label><input id="nm" maxlength="60" placeholder="VD: Cơm trưa" value="${esc(d.name)}"></div><div><label>Tổng phí/ship</label><input id="sh" inputmode="numeric" maxlength="11" placeholder="0" value="${esc(d.ship)}"></div><div><label>Tổng giảm giá</label><input id="ds" inputmode="numeric" maxlength="11" placeholder="0" value="${esc(d.disc)}"></div></div>
  <div class="sp" style="margin:12px 0"><div><label>QR chuyển khoản (lưu cho các bill sau)</label><input type="file" id="f" accept="image/png,image/jpeg,image/webp"></div>${d.qr?`<img class="qr" style="width:80px" src="${d.qr}" alt="QR">`:''}</div><div class="err" id="er"></div><button id="ok">Tiếp tục</button></div>`;
  const sy=()=>{d.type=$('#ty').value;d.name=cleanTxt($('#nm').value);d.n=parseInt($('#n').value)||0;d.ship=fin($('#sh').value);d.disc=fin($('#ds').value)};
  $('#n').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,2)};
  ['#sh','#ds'].forEach(s=>$(s).oninput=e=>{e.target.value=fin(e.target.value)});
  $('#nm').oninput=e=>{e.target.value=cleanTxt(e.target.value)};
  $('#f').onchange=e=>{const f=e.target.files[0];if(!f)return;sy();readImg(f,safe(async u=>{await api('/me/qr',{method:'PUT',body:{qr:u}});me.qr=u;d.qr=u;render()}))};
  $('#ok').onclick=()=>{sy();if(d.n<1||d.n>50){$('#er').textContent='Số người phải là số nguyên từ 1 đến 50';return}const mk=()=>({name:'',items:[{item:'',qty:'1',price:''}]});if(!d.rows)d.rows=Array.from({length:d.n},mk);else{while(d.rows.length>d.n){d.rows.pop();if(d.paid)d.paid.pop()}while(d.rows.length<d.n)d.rows.push(mk())}d.step=2;render()};return}
 const dt=d.date?new Date(d.date):new Date(),ship=money(d.ship),dis=money(d.disc);
 v.innerHTML=`<div class="card"><div class="item" style="border:0;padding:0 0 8px"><h2 style="margin:0">${d.editId?'Sửa · ':''}Đơn ${esc(d.type)}${d.name?' · '+esc(d.name):''} · ${dt.toLocaleDateString('vi-VN')} ${dt.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}</h2><button class="g s" id="b1">${ic('bk')}Sửa chung</button></div>
 <div class="ln h"><span>#</span><span>Tên</span><span>Món</span><span>SL</span><span>Đơn giá (đ)</span><span></span></div>
 ${d.rows.map((r,i)=>r.items.map((x,j)=>`<div class="ln"><span class="mu n">${j?'':i+1}</span>${j?'<span class="e"></span>':`<input class="nm" list="ppl" data-i="${i}" data-f="name" placeholder="Tên người" value="${esc(r.name)}">`}<input data-i="${i}" data-j="${j}" data-f="item" placeholder="Món" value="${esc(x.item)}"><input data-i="${i}" data-j="${j}" data-f="qty" inputmode="numeric" maxlength="2" placeholder="SL" value="${esc(x.qty)}"><input data-i="${i}" data-j="${j}" data-f="price" inputmode="numeric" maxlength="11" placeholder="Đơn giá" value="${esc(fin(x.price))}"><span class="ac"><button class="g" data-a="${i}" title="Thêm món" aria-label="Thêm món">${ic('plus',16)}</button><button class="g" data-x="${i},${j}" title="Xoá" aria-label="Xoá">${ic('trash',16)}</button></span></div>`).join('')).join('')}
 <datalist id="ppl">${PPL.map(p=>`<option>${esc(p)}</option>`).join('')}</datalist>
 <button class="g s" id="ap">${ic('plus')}Thêm người</button>
 <div class="sum" id="tt"></div><div class="err" id="er"></div>
 <div class="sp"><button id="sv">${d.editId?'Lưu thay đổi':'Tính tiền & lưu'}</button><button class="g" id="cx">Huỷ</button></div></div>`;
 const upd=()=>{const n=d.rows.length,c=calc({ship,disc:dis,rows:d.rows}),s=c.reduce((a,x)=>a+x.sub,0);$('#tt').innerHTML=`Tiền món <b>${fmt(s)}</b> + Phí/ship <b>${fmt(ship)}</b> − Giảm <b>${fmt(dis)}</b> = <b>${fmt(s+ship-dis)}</b><br><span class="mu">Mỗi người (${n}): ship ≈ +${fmt(ship/n)} · giảm ≈ −${fmt(dis/n)}</span>`};upd();
 v.querySelectorAll('input[data-i]').forEach(inp=>inp.oninput=()=>{const f=inp.dataset.f;inp.value=f=='price'?fin(inp.value):f=='qty'?inp.value.replace(/\D/g,'').slice(0,2):cleanTxt(inp.value);const r=d.rows[inp.dataset.i];if(inp.dataset.j!==undefined)r.items[inp.dataset.j][f]=inp.value;else r.name=inp.value;upd()});
 v.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{d.rows[b.dataset.a].items.push({item:'',qty:'1',price:''});render()});
 v.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.x.split(',').map(Number),r=d.rows[i];if(r.items.length>1)r.items.splice(j,1);else if(d.rows.length>1){d.rows.splice(i,1);if(d.paid)d.paid.splice(i,1)}d.n=d.rows.length;render()});
 $('#ap').onclick=()=>{d.rows.push({name:'',items:[{item:'',qty:'1',price:''}]});if(d.paid)d.paid.push(false);d.n=d.rows.length;render()};
 $('#b1').onclick=()=>{d.step=1;render()};$('#cx').onclick=()=>{if(d.editId)tab='hist';draft=null;render()};
 $('#sv').onclick=safe(async()=>{
  if(d.rows.some(r=>!r.name.trim()||sub(r)<=0||r.items.some(x=>(x.item.trim()||money(x.price))&&(!money(x.price)||!(parseInt(x.qty)>0))))){$('#er').textContent='Mỗi người cần có tên, ít nhất một món; mỗi món cần số lượng ≥ 1 và đơn giá > 0';return}
  const body={type:d.type,name:d.name||('Đơn '+d.type),ship,disc:dis,qr:d.qr||'',rows:d.rows.map(r=>({name:r.name.trim(),items:r.items.filter(x=>x.item.trim()||money(x.price)).map(x=>({item:x.item.trim(),qty:parseInt(x.qty),price:money(x.price)}))}))};
  let b;
  if(d.editId){body.paid=d.rows.map((_,i)=>!!(d.paid&&d.paid[i]));b=await api('/bills/'+d.editId,{method:'PUT',body});tab='hist'}
  else b=await api('/bills',{method:'POST',body});
  PPL=null;draft=null;detail=b;openId=b.id;render()});
}

function vDetail(){
 const b=detail;if(!b){openId=null;return render()}
 const c=calc(b),qr=b.qr,pd=b.paid.filter(Boolean).length,got=c.reduce((s,x,i)=>s+(b.paid[i]?x.pay:0),0),n=b.rows.length,T=total(b),ev=split(b.disc,n);
 const its=r=>r.items.map(x=>x.item+((parseInt(x.qty)||0)>1?' ×'+x.qty:'')).join(', '),dt=t=>new Date(t).toLocaleString('vi-VN');
 $('#v').innerHTML=`<div class="bkr"><button class="g s" id="bk">${ic('bk')}Quay lại</button></div>${hd(esc(b.name)+(b.by!=me.username?` <span class="pill">của ${esc(b.by)}</span>`:''),`<div class="sp"><button class="g s" id="pr">${ic('img')}Xuất ảnh bill</button><button class="g s" id="cp">${ic('copy')}Sao chép tin nhắn</button></div>`)}
 <p class="mu meta">${esc(b.type)}, tạo bởi ${esc(b.by)} lúc ${dt(b.date)}${b.edited?', sửa lúc '+dt(b.edited):''}.${b.closed?' Đã hoàn tất lúc '+dt(b.closedAt)+', không thể sửa hoặc xoá.':''}</p>
 <div class="two"><div class="card np"><div class="prog"><b>${fmt(got)}</b><span class="mu">đã thu trên ${fmt(T)}, ${pd}/${n} người</span><div class="pr"><i style="width:${T?got/T*100:0}%"></i></div></div>
 ${b.rows.map((r,i)=>`<label class="pd">${av(i)}<div class="sp1"><b>${esc(r.name)}</b><span class="mu">${esc(its(r))}</span></div><b class="amt">${fmt(c[i].pay)}</b><input type="checkbox" data-p="${i}" ${b.paid[i]?'checked':''} ${b.closed?'disabled':''} aria-label="Đã trả"></label>`).join('')}
 <div class="err" id="er" style="padding:0 18px"></div>${c.some((x,i)=>x.ds!==ev[i])?'<p class="mu small" style="padding:0 18px 14px">Có người được giảm hết tiền món (trả 0đ), phần giảm dư đã chia lại cho những người còn lại.</p>':''}</div>
 <div class="stk">${rcpt(b.name,dt(b.date)+', '+b.by,b.rows.map((r,i)=>({n:r.name,it:its(r),p:c[i].pay})),b.ship,b.disc,T,qr)}</div></div>`;
 $('#bk').onclick=closeDetail;
 $('#pr').onclick=()=>billImg(b,c,qr,b.by);
 $('#cp').onclick=()=>{const t=b.name+' ('+b.type+')\n'+b.rows.map((r,i)=>r.name+': '+fmt(c[i].pay)).join('\n')+'\nTổng: '+fmt(total(b));try{navigator.clipboard.writeText(t).then(()=>$('#cp').textContent='Đã sao chép',()=>$('#cp').textContent='Không sao chép được')}catch(e){$('#cp').textContent='Không sao chép được'}};
 document.querySelectorAll('[data-p]').forEach(k=>k.onchange=async()=>{try{await api('/bills/'+b.id+'/paid',{method:'PUT',body:{index:+k.dataset.p,value:k.checked}});b.paid[+k.dataset.p]=k.checked;vDetail()}catch(e){k.checked=!k.checked;if(e.status==401){me=null;render()}else $('#er').textContent=e.message}});
}

async function vHist(){
 if(openId&&detail)return vDetail();
 $('#v').innerHTML='<p class="mu">Đang tải…</p>';
 B=await api('/bills');
 $('#v').innerHTML=`${hd('Lịch sử')}${B.length?`<div class="card np">${B.map(b=>{const p=b.paid.filter(Boolean).length,n=b.rows.length;return `<div class="lr"><div class="mn1" data-o="${b.id}"><div class="nm">${esc(b.name)}</div><div class="mu s2">${esc(b.type)}, ${new Date(b.date).toLocaleString('vi-VN')}, ${n} người <span class="pill">${b.isScan?'Quét ảnh':'Nhập tay'}</span></div></div><div class="st" data-o="${b.id}"><div class="mu s2" style="margin-bottom:5px">${p}/${n} đã trả</div><div class="pr"><i style="width:${p/n*100}%"></i></div></div><div class="am" data-o="${b.id}">${fmt(total(b))}</div>${b.closed?`<span class="tg ok">${ic('lock',12)}Hoàn tất</span>`:'<span class="tg">Đang thu</span>'}<div class="acts">${b.closed?'':`<button class="g s" data-e="${b.id}">${ic('edit',15)}Sửa</button><button class="g s" data-c="${b.id}">${ic('check',15)}Hoàn tất</button><button class="d s" data-x="${b.id}">${ic('trash',15)}Xoá</button>`}</div></div>`}).join('')}</div>`:`<div class="card" style="text-align:center;padding:48px 20px"><h2>Chưa có bill nào</h2><p class="mu" style="margin-top:6px">Chụp bill giao đồ ăn ở mục Quét bill để chia tiền trong vài giây.</p></div>`}`;
 document.querySelectorAll('[data-o]').forEach(e=>e.onclick=()=>openBill(e.dataset.o));
 document.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>askC('Xoá bill này?','Bill sẽ bị xoá vĩnh viễn và không thể khôi phục.','Xoá',safe(async()=>{await api('/bills/'+e.dataset.x,{method:'DELETE'});PPL=null;vHist()})));
 document.querySelectorAll('[data-e]').forEach(e=>e.onclick=safe(async()=>{const b=await api('/bills/'+e.dataset.e);if(b.closed)return vHist();if(b.scan){startScanEdit(b);return}draft={step:1,editId:b.id,date:b.date,type:b.type,name:b.name,n:b.rows.length,ship:fin(b.ship),disc:fin(b.disc),qr:b.qr||'',paid:b.paid.slice(),rows:b.rows.map(r=>({name:r.name,items:r.items.map(x=>({item:x.item,qty:String(x.qty),price:fin(x.price)}))}))};tab='new';openId=null;detail=null;render()}));
 document.querySelectorAll('[data-c]').forEach(e=>e.onclick=()=>{const b=B.find(z=>z.id==e.dataset.c),c=calc(b),n=b.rows.length,pd=b.paid.filter(Boolean).length,left=c.reduce((s,x,i)=>s+(b.paid[i]?0:x.pay),0);
  askC(pd==n?'Hoàn tất bill?':'Bill chưa thu đủ tiền',(pd==n?'Tất cả '+n+' người đã thanh toán. ':'Còn '+(n-pd)+'/'+n+' người chưa thanh toán (thiếu '+fmt(left)+'). ')+'Sau khi hoàn tất, bill bị khóa: KHÔNG được sửa, xoá hay đổi trạng thái thanh toán nữa. Bạn muốn tiếp tục?','Hoàn tất',safe(async()=>{await api('/bills/'+b.id+'/close',{method:'POST'});vHist()}))});
}

async function vStat(){
 $('#v').innerHTML='<p class="mu">Đang tải…</p>';
 B=await api('/bills');
 const lim=range?Date.now()-range*864e5:0,all=B.filter(b=>new Date(b.date)>=lim),by={};let sum=0,unpaid=0;
 all.forEach(b=>{const t=total(b),c=calc(b);sum+=t;(by[b.type]=by[b.type]||{c:0,s:0}).c++;by[b.type].s+=t;c.forEach((x,i)=>{if(!b.paid[i])unpaid+=x.pay})});
 const mx=Math.max(1,...Object.values(by).map(x=>x.s));
 $('#v').innerHTML=`${hd('Thống kê',`<select id="rg" class="auto">${[[7,'7 ngày'],[30,'30 ngày gần đây'],[90,'90 ngày'],[0,'Tất cả']].map(([v,l])=>`<option value="${v}" ${v==range?'selected':''}>${l}</option>`).join('')}</select>`)}<div class="card"><div class="kp"><div><b>${all.length}</b><span>Bill đã chia</span></div><div><b>${fmt(sum)}</b><span>Tổng tiền</span></div><div><b class="bad">${fmt(unpaid)}</b><span>Chưa thu</span></div></div><h2 style="margin-bottom:6px">Theo loại đơn</h2>${Object.entries(by).sort((a,b)=>b[1].s-a[1].s).map(([k,x])=>`<div class="bl"><span>${esc(k)}, ${x.c} bill</span><div><div class="bar" style="width:${x.s/mx*100}%"></div></div><em>${fmt(x.s)}</em></div>`).join('')||'<p class="mu">Chưa có dữ liệu.</p>'}</div>`;
 $('#rg').onchange=e=>{range=+e.target.value;vStat()};
}

async function vAll(){
 if(!isAdmin()){tab='new';return render()}
 if(openId&&detail)return vDetail();
 $('#v').innerHTML='<p class="mu">Đang tải…</p>';
 B=await api('/bills?scope=all');
 const us=[...new Set(B.map(b=>b.by))].sort(),rows=B.filter(b=>!fu||b.by==fu),sum=rows.reduce((s,b)=>s+total(b),0);
 $('#v').innerHTML=`${hd('Quản trị: tất cả bill',`<select id="fu" class="auto"><option value="">Tất cả người tạo</option>${us.map(u=>`<option ${u==fu?'selected':''}>${esc(u)}</option>`).join('')}</select>`)}<p class="mu meta">${rows.length} bill, tổng ${fmt(sum)}</p>${rows.length?`<div class="card np">${rows.map(b=>{const p=b.paid.filter(Boolean).length,n=b.rows.length;return `<div class="lr" data-o="${b.id}" style="cursor:pointer"><div class="mn1"><div class="nm">${esc(b.name)}</div><div class="mu s2">${esc(b.type)}, ${new Date(b.date).toLocaleString('vi-VN')}, tạo bởi ${esc(b.by)}</div></div><div class="st"><div class="mu s2" style="margin-bottom:5px">${p}/${n} đã trả</div><div class="pr"><i style="width:${p/n*100}%"></i></div></div><div class="am">${fmt(total(b))}</div>${b.closed?`<span class="tg ok">${ic('lock',12)}Hoàn tất</span>`:'<span class="tg">Đang thu</span>'}</div>`}).join('')}</div>`:'<div class="card"><p class="mu">Chưa có bill.</p></div>'}`;
 $('#fu').onchange=e=>{fu=e.target.value;vAll()};
 document.querySelectorAll('[data-o]').forEach(e=>e.onclick=()=>openBill(e.dataset.o));
}

api('/me').then(u=>{me=u}).catch(()=>{me=null}).finally(render);