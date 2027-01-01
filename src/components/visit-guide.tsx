'use client';

import { useState } from 'react';
import { ArrowRight, Check, ListChecks } from 'lucide-react';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';

export function RoomGuide({lang}:{lang:Lang}) {
  const l=copy(lang);
  const [active,select]=useState(0);
  const rooms=[
    [l('Salon','Living room','غرفة الجلوس'),l('Demandez une vue d’ensemble et un gros plan des éventuelles traces d’humidité autour des fenêtres.','Ask for a wide shot and a close-up of any signs of damp around the windows.','اطلب صورة عامة وصورة قريبة لأي آثار رطوبة حول النوافذ.')],
    [l('Chambre','Bedroom','غرفة النوم'),l('Indiquez les volets à vérifier et les murs que vous aimeriez voir en photo.','Identify the shutters you want checked and the walls you’d like photographed.','حدّد مصاريع النوافذ التي تريد فحصها والجدران التي تودّ تصويرها.')],
    [l('Cuisine','Kitchen','المطبخ'),l('Demandez une photo sous l’évier pour repérer les éventuelles traces de fuite.','Ask for a photo under the sink to look for visible signs of leaks.','اطلب صورة أسفل الحوض للتحقق من وجود آثار تسرّب المياه.')],
    [l('Salle de bain','Bathroom','الحمّام'),l('Précisez les joints et les zones autour de la douche à examiner.','Point out the seals and areas around the shower you want examined.','حدّد الفواصل والمناطق حول الدش التي تريد معاينتها.')]
  ];
  return <section id="rooms" className="wrap4 section4 room-guide">
    <div>
      <div className="kicker">{l('Plan illustratif','Illustrative floor plan','مخطط توضيحي')}</div>
      <h2>{l('Une visite, pièce par pièce.','A visit, room by room.','معاينة غرفةً بغرفة.')}</h2>
      <p>{l('Choisissez une pièce pour découvrir une question à poser avant la visite.','Choose a room for an idea of what to ask before a visit.','اختر غرفة لتكتشف ما يمكنك طلبه قبل المعاينة.')}</p>
      <div className="room-options">{rooms.map(([name],i)=>
        <button key={i} type="button" aria-pressed={i===active} onClick={()=>select(i)}>{i+1} · {name}</button>)}</div>
      <div className="room-tip" aria-live="polite"><strong>{rooms[active][0]}</strong><p>{rooms[active][1]}</p></div>
    </div>
    <div className="floor-plan" dir="ltr">
      <svg viewBox="0 0 400 320" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        {['M15 15H215V190H15Z','M215 15H385V190H215Z','M15 190H215V305H15Z','M215 190H385V305H215Z'].map((d,i)=>
          <path key={i} d={d} stroke="none" fill={i===active?'#e7d6ac':'#fdfaf2'}/>)}
        <path strokeWidth="6" d="M15 15H385V305H15ZM215 15V132M215 172V305M15 190H150M190 190H246M286 190H385"/>
        <path d="M215 132H255A40 40 0 0 1 215 172M150 190V150A40 40 0 0 1 190 190M286 190V230A40 40 0 0 1 246 190" opacity=".55"/>
        <g strokeWidth="1.6">
          <rect x="36" y="36" width="116" height="43" rx="8"/><path d="M45 79V47H143V79M94 47V79"/>
          <rect x="64" y="97" width="64" height="30" rx="15"/><circle cx="45" cy="151" r="15"/>
          <path d="M45 141V161M35 151H55M38 144L52 158M38 158L52 144"/>
          <rect x="254" y="32" width="92" height="102" rx="4"/><path d="M254 70H346M254 78H346"/>
          <rect x="261" y="40" width="35" height="21" rx="5"/><rect x="304" y="40" width="35" height="21" rx="5"/>
          <path d="M29 207H55V266H197V291H29Z"/><rect x="71" y="271" width="36" height="15" rx="4"/>
          <circle cx="157" cy="278" r="7"/><circle cx="179" cy="278" r="7"/>
          <rect x="235" y="245" width="82" height="46" rx="12"/><circle cx="247" cy="268" r="3"/>
          <rect x="338" y="251" width="30" height="40" rx="6"/><ellipse cx="353" cy="271" rx="9" ry="12"/>
        </g>
      </svg>
      {rooms.map(([name],i)=><button type="button" key={i} aria-label={name} aria-pressed={active===i}
        onClick={()=>select(i)} style={{left:['43%','82%','29%','81%'][i],top:['32%','50%','72%','69%'][i]}}>{i+1}</button>)}
    </div>
  </section>
}

export function VisitChecklist({lang}:{lang:Lang}) {
  const l=copy(lang);
  const [done,setDone]=useState<number[]>([]);
  const items=[
    l('Identifier le quartier et le type de logement','Identify the neighborhood and type of home','تحديد الحي ونوع السكن'),
    l('Choisir une période pour la visite','Choose a date range for the visit','اختيار فترة مناسبة للمعاينة'),
    l('Lister les pièces et les détails à photographier','List the rooms and details to photograph','تحديد الغرف والتفاصيل المطلوب تصويرها'),
    l('Préparer mes questions sur les frais','Prepare questions about costs','تحضير أسئلتي حول التكاليف')
  ];
  return <section className="wrap4 visit-prep section4">
    <div><div className="kicker"><ListChecks/>{l('Avant le devis','Before your quote','قبل طلب السعر')}</div>
      <h2>{l('Préparez votre première visite.','Plan your first visit.','حضّر لمعاينتك الأولى.')}</h2>
      <p>{l('Ce pense-bête reste sur cette page. Vos choix ne sont ni enregistrés ni envoyés.','This checklist is just for you. Your selections aren’t saved or sent.','هذه القائمة لك فقط. لن تُحفظ اختياراتك أو تُرسل.')}</p>
    </div>
    <div className="check-paper">
      <div className="check-progress"><progress value={done.length} max={items.length} aria-label={l('Préparation','Preparation','التحضير')}/><bdi dir="ltr" aria-live="polite">{done.length} / {items.length}</bdi></div>
      {items.map((item,i)=><label key={i}>
        <input type="checkbox" checked={done.includes(i)} onChange={()=>setDone(prev=>prev.includes(i)?prev.filter(n=>n!==i):[...prev,i])}/>
        <span aria-hidden="true"><Check size={16}/></span>{item}
      </label>)}
      <a className="ink-button" href="#contact">{l('Passer au devis','Request a quote','طلب عرض سعر')}<ArrowRight size={18}/></a>
    </div>
  </section>
}
