import { QuoteMessage } from '@/components/quote-message';
import { RoomGuide, VisitChecklist } from '@/components/visit-guide';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowDown, ShieldCheck, LockKeyhole, MapPin, ClipboardCheck, Wrench, KeyRound, FolderOpen, Plus } from 'lucide-react';
import { language } from '@/lib/i18n-server';
import { money } from '@/lib/i18n';
import { copy, labels } from '@/lib/copy';
import { configured, supabaseServer } from '@/lib/supabase/server';
import { submitContactInquiry } from '@/actions/admin-users';
import { Locales, Wordmark } from '@/components/identity';
import terrace from '../../public/tanger.webp';

async function pricing() {
  if (!configured()) return null;
  try {
    const db = await supabaseServer();
    const {data,error} = await db.from('subscription_plans')
      .select('id,monthly_mad,percent_of_collected_rent').eq('is_active',true);
    return error ? null : data;
  } catch {return null;}
}

export default async function Home({searchParams}:{searchParams:Promise<{contact_error?:string;contact_notice?:string;service?:string}>}) {
  const [lang,params,plans]=await Promise.all([language(),searchParams,pricing()]);
  const l=copy(lang), city=labels(lang).city;
  const signup=l('Créer mon espace','Create my account','إنشاء حساب');
  const login=l('Connexion','Sign in','تسجيل الدخول');
  const contact=l('Nous contacter','Contact us','تواصل معنا');
  const ask=l('Demander un devis','Request a quote','اطلب عرض سعر');
  const nav=[
    ['services',l('Services','Services','الخدمات')],['how',l('Comment ça marche','How it works','كيف تعمل المنصة')],
    ['plans',l('Tarifs','Pricing','الأسعار')],['faq',l('Questions','FAQ','الأسئلة')],['contact',l('Contact','Contact','تواصل معنا')]
  ];
  const services=[
    [ClipboardCheck,l('Visites sur place','On-site visits','المعاينات الميدانية'),l('Demandez une visite et consultez le rapport, les points contrôlés et les photos.','Request a visit and review the checklist, photos and findings.','اطلب معاينة وراجع قائمة الفحص والصور والملاحظات.')],
    [Wrench,l('Suivi des travaux','Repairs','متابعة الإصلاحات'),l('Signalez un problème, examinez le devis et suivez les travaux jusqu’à la clôture.','Report an issue, review the quote and follow the job through to completion.','أبلغ عن مشكلة وراجع عرض السعر وتابع الإصلاح حتى إغلاق الطلب.')],
    [KeyRound,l('Gestion locative','Rental management','إدارة الإيجارات'),l('Retrouvez vos contrats, les loyers enregistrés et les dépenses de chaque bien.','Check leases, recorded rent and expenses for each property.','راجع العقود والإيجارات المسجلة ومصاريف كل عقار.')],
    [FolderOpen,l('Dossier privé','Private records','ملفات خاصة'),l('Conservez les documents de votre logement avec vos rapports de visite.','Keep property documents alongside your inspection reports.','احتفظ بوثائق منزلك وتقارير المعاينة في مكان واحد.')]
  ] as const;
  const guide=[
    [l('Choisissez le logement et demandez une visite.','Choose a home and request a visit.','اختر العقار واطلب معاينة.'),l('Retrouvez la date dans votre espace dès que la visite est planifiée.','See the date in your account once scheduled.','يظهر الموعد في حسابك بعد تحديده.'),l('Ouvrez le rapport et les photos disponibles après la visite.','Review the report and available photos after the visit.','راجع التقرير والصور المتاحة بعد المعاينة.')],
    [l('Décrivez le problème dans votre espace.','Describe the issue in your account.','صف المشكلة في حسابك.'),l('Comparez le montant et les travaux proposés.','Review the cost and scope of work.','راجع التكلفة ونطاق العمل.'),l('Acceptez ou refusez le devis et suivez votre demande.','Accept or decline the quote and track the request.','اقبل العرض أو ارفضه وتابع الطلب.')],
    [l('Ouvrez le dossier du logement loué.','Open the rental property record.','افتح ملف العقار المؤجر.'),l('Consultez les loyers enregistrés.','Check recorded rent.','راجع الإيجارات المسجلة.'),l('Comparez les revenus et les dépenses du mois.','Compare monthly income and expenses.','قارن مداخيل الشهر ومصاريفه.')],
    [l('Ouvrez la rubrique Documents.','Open Documents.','افتح قسم الوثائق.'),l('Repérez le bien concerné.','Find the relevant property.','حدّد العقار المعني.'),l('Consultez les fichiers disponibles dans votre espace.','View the files available in your account.','اطّلع على الملفات المتاحة في حسابك.')]
  ];
  const steps=[
    l('Ajoutez votre logement à Tanger.','Add your home in Tangier.','أضف منزلك في طنجة.'),
    l('Transmettez vos justificatifs pour examen.','Submit your documents for review.','أرسل الوثائق المطلوبة للمراجعة.'),
    l('Demandez une visite ou une intervention.','Request a visit or a repair.','اطلب معاينة أو إصلاحاً.')
  ];
  const offers=[
    ['basic','Basic Care',l('Pour un logement inoccupé','For an unoccupied home','للمنازل غير المشغولة')],
    ['care','Care Plus',l('Pour un suivi régulier','For regular care','للمتابعة المنتظمة')],
    ['full','Full Management',l('Pour un bien loué','For rental properties','للعقارات المؤجرة')]
  ];
  const faq=[
    [l('Puis-je adapter le service à mon budget ?','Can I tailor the service to my budget?','هل يمكن تكييف الخدمة مع ميزانيتي؟'),l('Indiquez vos priorités et, si vous le souhaitez, votre budget en dirhams. Demandez à comparer une visite ponctuelle et un suivi régulier avant de choisir.','Share your priorities and, if you wish, your budget in dirhams. Ask to compare a one-time visit with ongoing care before you choose.','اذكر أولوياتك وميزانيتك بالدرهم إن شئت. اطلب مقارنة سعر معاينة واحدة بالمتابعة المنتظمة قبل الاختيار.')],
    [l('Où intervenez-vous ?','Where do you operate?','أين تتوفر الخدمة؟'),l('Nous démarrons à Tanger. Indiquez le quartier de votre logement pour vérifier la disponibilité.','We are starting in Tangier. Tell us your neighbourhood so we can check availability.','نبدأ في طنجة. أخبرنا بالحي الذي يقع فيه منزلك لنتحقق من توفر الخدمة.')],
    [l('Qui valide les travaux ?','Who approves repairs?','من يوافق على الإصلاحات؟'),l('Vous pouvez accepter ou refuser les devis dans votre espace. Les autorisations d’urgence se règlent séparément.','You can accept or decline quotes in your account. Emergency authorizations are managed separately.','يمكنك قبول عروض الأسعار أو رفضها في حسابك. تُدار أذونات الطوارئ بشكل منفصل.')],
    [l('Comment suivre une visite ?','How do I follow a visit?','كيف أتابع المعاينة؟'),l('Consultez la date prévue dans la rubrique Visites. Le rapport y sera disponible une fois la visite finalisée.','Open Inspections to check the scheduled date. The report appears there once the visit is finalized.','افتح قسم المعاينات للاطلاع على الموعد. سيظهر التقرير هناك بعد إتمام المعاينة.')],
    [l('La création du compte est-elle payante ?','Is there a signup fee?','هل توجد رسوم لإنشاء الحساب؟'),l('Créer un compte ne déclenche aucun paiement. Contactez-nous pour confirmer le périmètre et le tarif de votre formule.','Creating an account does not charge you. Contact us to confirm plan coverage and pricing.','لن تدفع شيئاً عند إنشاء الحساب. تواصل معنا لتأكيد الخدمات المشمولة والسعر.')]
  ];
  return <div className="coast" id="top">
    <a className="skip-home" href="#home-content">{l('Aller au contenu','Skip to content','انتقل إلى المحتوى')}</a>
    <header className="coast-nav wrap4">
      <Wordmark/>
      <nav>{nav.map(([id,title])=><a key={id} href={'#'+id}>{id==='how'?l('Étapes','Steps','الخطوات'):id==='faq'?l('FAQ','FAQ','الأسئلة'):title}</a>)}</nav>
      <Locales lang={lang}/>
      <Link href="/login" className="enter">{login}<ArrowRight size={16}/></Link>
    </header>
    <main id="home-content" tabIndex={-1}>
      <section className="opening wrap4">
        <div>
          <div className="kicker"><MapPin size={16}/>{city} · {l('Maroc','Morocco','المغرب')}</div>
          <h1>{l('Votre maison au Maroc,','Your home in Morocco,','بيتك في المغرب،')} <em>{l('même de loin.','even from afar.','قريب منك دائماً.')}</em></h1>
          <p>{l('Vous vivez à l’étranger ? À Tanger, suivez les visites de votre logement en photos, examinez les devis et décidez des travaux à distance.','Living abroad? See photos from visits to your Tangier home, review repair quotes and decide what goes ahead.','تعيش خارج المغرب؟ تابع معاينات منزلك في طنجة بالصور، وراجع عروض الأسعار وقرّر ما تودّ إصلاحه عن بُعد.')}</p>
          <div className="coast-actions"><a href="#contact" className="ink-button">{ask}<ArrowRight size={19}/></a>
            <a href="#services">{l('Découvrir les services','Explore services','اكتشف الخدمات')}<ArrowDown size={16}/></a></div>
          <div className="signup-note"><ShieldCheck size={18}/>{l('Sans compte, sans paiement et sans engagement.','No account, payment or commitment required.','دون حساب أو دفع أو التزام.')}</div>
        </div>
        <Image src={terrace} alt={l('Illustration d’une terrasse sur la baie de Tanger','Illustrated terrace overlooking Tangier Bay','رسم لشرفة تطل على خليج طنجة')} priority sizes="(max-width: 800px) 100vw, (max-width: 1340px) 47vw, 590px"/>
      </section>
      <section className="trust-line wrap4" aria-label={l('Le suivi de votre logement','How you stay informed','كيف تتابع عقارك')}>
        <div><ClipboardCheck/><div><h2>{l('Après la visite','After a visit','بعد المعاينة')}</h2><p>{l('Consultez le rapport et les photos disponibles.','Review the report and available photos.','راجع التقرير والصور المتاحة.')}</p></div></div>
        <div><Wrench/><div><h2>{l('Avant les travaux','Before repairs','قبل الإصلاحات')}</h2><p>{l('Acceptez ou refusez le devis dans votre espace.','Accept or decline the quote in your account.','اقبل عرض السعر أو ارفضه في حسابك.')}</p></div></div>
        <div><KeyRound/><div><h2>{l('Pour vos locations','For rental homes','للعقارات المؤجرة')}</h2><p>{l('Comparez les loyers enregistrés et les dépenses.','Compare recorded rent with expenses.','قارن الإيجارات المسجلة بالمصاريف.')}</p></div></div>
      </section>
      <section className="band4" id="services"><div className="wrap4 section4">
        <div className="kicker">{nav[0][1]}</div>
        <h2>{l('Que souhaitez-vous faire ?','What would you like to do?','ماذا تريد أن تفعل؟')}</h2>
        <div className="guide-grid">{services.map(([Icon,title,body],i)=>
          <details name="journey" key={title} open={i===0}>
            <summary><Icon size={22}/>{title}<Plus size={19}/></summary>
            <div><p>{body}</p>
              <ol>{guide[i].map(step=><li key={step}>{step}</li>)}</ol>
              <a href={i===0?'/?service=One-time%20Inspection#contact':'#contact'}>{i===0?l('Parler d’une visite','Ask about a visit','استفسر عن معاينة'):contact}<ArrowRight size={17}/></a>
            </div>
          </details>)}</div>
      </div></section>
      <RoomGuide lang={lang}/>
      <section className="wrap4 section4 split4" id="how"><div><h2>{l('Prêt à nous confier votre logement ?','Ready to get started?','هل أنت مستعد للبدء؟')}</h2><Link className="ink-button account-start" href="/signup">{signup}<ArrowRight size={18}/></Link></div>
        <ol>{steps.map((step,i)=><li key={step}><span dir="ltr">0{i+1}</span>{step}</li>)}</ol>
      </section>
      <section className="wrap4 section4" id="plans"><div className="kicker">{nav[2][1]}</div>
        <h2>{l('À chaque logement sa formule.','Care that fits your home.','خطة تناسب منزلك.')}</h2>
        <div className="plans4">{offers.map(([id,service,description],i)=>{
          const plan=plans?.find(p=>p.id===id);
          if(plans && !plan)return null;
          const price=plan?.monthly_mad!=null?money(plan.monthly_mad,lang):plan?.percent_of_collected_rent!=null?plan.percent_of_collected_rent+'%':null;
          const PlanIcon=[KeyRound,ClipboardCheck,FolderOpen][i];
          return <article key={id}>
            <PlanIcon size={26} strokeWidth={1.6} aria-hidden="true"/>
            <h3>{[l('Essentiel','Essential','الأساسية'),l('Suivi régulier','Regular care','المتابعة'),l('Gestion complète','Full management','الإدارة الكاملة')][i]}</h3>
            <p>{description}</p><strong>{price||l('Sur demande','On request','عند الطلب')}</strong>
            {price&&<small>{plan?.monthly_mad!=null?l('par mois','per month','شهرياً'):l('des loyers encaissés','of rent collected','من الإيجار المحصّل')}</small>}
            <a href={'/?service='+encodeURIComponent(service)+'#contact'}>{ask}<ArrowRight size={17}/></a>
          </article>
        })}</div>
        <div className="single-visit"><div><h3>{l('Une seule visite vous suffit ?','Only need one visit?','هل تحتاج إلى معاينة واحدة؟')}</h3>
          <p>{l('Précisez le quartier et la période souhaitée pour demander un tarif ponctuel.','Tell us the neighborhood and preferred dates to ask for a one-time price.','اذكر الحي والموعد المناسب لطلب سعر معاينة واحدة.')}</p></div>
          <a href="/?service=One-time%20Inspection#contact">{l('Demander le tarif','Ask for a price','استفسر عن السعر')}<ArrowRight size={18}/></a></div>
      </section>
      <VisitChecklist lang={lang}/>
      <section className="wrap4 section4 split4" id="faq"><h2>{l('Questions fréquentes','Common questions','الأسئلة الشائعة')}</h2>
        <div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus size={20}/></summary><p>{a}</p></details>)}</div>
      </section>
      <section id="contact" className="contact4"><div className="wrap4 section4 split4">
        <div><div className="kicker">{contact}</div><h2>{l('Parlons de votre logement.','Tell us about your home.','حدّثنا عن منزلك.')}</h2>
          <p className="quote-intro">{l('Indiquez vos priorités, la date souhaitée et votre budget si vous en avez un. Cette demande ne réserve aucune visite et ne vaut pas accord pour des travaux.','Tell us your priorities, preferred date and budget if you have one. This inquiry does not book a visit or authorize repairs.','اذكر أولوياتك والموعد المناسب وميزانيتك إن شئت. هذا الطلب لا يحجز معاينة ولا يأذن بأي إصلاحات.')}</p>
          <div className="privacy-note"><LockKeyhole size={21}/><p>{l('Le quartier et votre besoin suffisent. Gardez vos clés, codes d’accès et documents personnels pour un échange sécurisé.','Your neighborhood and a short description are enough. Keep access codes and personal documents out of this form.','يكفي ذكر الحي ووصف الطلب. لا تضع رموز الدخول أو الوثائق الشخصية هنا.')}</p></div>
        </div>
        <form action={submitContactInquiry}>
          {params.contact_error&&<p role="alert">{l('Envoi impossible. Vérifiez les champs ou réessayez plus tard.','Unable to send. Check your details or try again later.','تعذّر الإرسال. راجع البيانات أو حاول لاحقاً.')}</p>}
          {params.contact_notice&&<p role="status">{l('Votre demande a été reçue.','Your inquiry has been received.','تم استلام طلبك.')}</p>}
          <label>{l('Nom complet','Full name','الاسم الكامل')}<input name="full_name" autoComplete="name" minLength={2} required/></label>
          <label>{l('Adresse e-mail','Email','البريد الإلكتروني')}<input name="email" dir="ltr" type="email" autoComplete="email" required/></label>
          <label>{l('Téléphone (facultatif)','Phone (optional)','الهاتف (اختياري)')}<input name="phone" dir="ltr" type="tel" autoComplete="tel"/></label>
          <label>{l('Ville','City','المدينة')}<input name="city" defaultValue={city} required/></label>
          <label className="wide4">{l('Service souhaité','Service','الخدمة المطلوبة')}<select name="service_interest" defaultValue={params.service||'Advice'} required>
            <option value="Advice">{l('Je souhaite un conseil','Help me choose','أحتاج إلى مساعدة في الاختيار')}</option>
            {offers.map(([,value,text])=><option key={value} value={value}>{text}</option>)}
            <option value="One-time Inspection">{l('Visite ponctuelle','One-time visit','معاينة واحدة')}</option>
          </select></label>
          <QuoteMessage lang={lang}/>
          <label className="wide4 consent4"><input type="checkbox" name="consent_accepted" required/>{l('J’accepte que DARIYA utilise ces informations pour répondre à ma demande.','I agree that DARIYA may use these details to respond to my inquiry.','أوافق على استخدام داريا لهذه البيانات للرد على طلبي.')}</label>
          <button className="ink-button wide4">{l('Envoyer ma demande','Send inquiry','إرسال الطلب')}<ArrowRight size={18}/></button>
        </form>
      </div></section>
    </main>
    <footer className="wrap4"><Wordmark/><Link href="/login">{login}</Link><Link href="/signup">{signup}</Link><Link href="/forgot-password">{l('Mot de passe oublié','Forgot password','نسيت كلمة المرور')}</Link>
      <a className="back-home" href="#top">{l('Haut de page','Back to top','أعلى الصفحة')}<ArrowDown size={16}/></a>
    </footer>
  </div>
}
