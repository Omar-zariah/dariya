'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';

export function QuoteMessage({ lang }: { lang: Lang }) {
  const l = copy(lang);
  const field = useRef<HTMLTextAreaElement>(null);
  const [canInsert, setCanInsert] = useState(false);
  const question = l(
    'Quel serait le prix total en MAD ? Pouvez-vous détailler les prestations incluses, les éventuels frais en plus et les options pour réduire le coût ?',
    'What would the total be in MAD? Could you list what’s included, any extra charges and ways to reduce the cost?',
    'ما التكلفة الإجمالية بالدرهم؟ هل يمكن توضيح الخدمات المشمولة وأي رسوم إضافية والخيارات المتاحة لتقليل التكلفة؟'
  );
  const available = (text: string) => !text.includes(question) && text.length + question.length + 2 <= 2000;
  useEffect(() => {
    const text = field.current?.value ?? '';
    setCanInsert(!text.includes(question) && text.length + question.length + 2 <= 2000);
  }, [question]);
  function insert() {
    const input = field.current;
    if (!input || !available(input.value)) return;
    input.value += (input.value ? '\n\n' : '') + question;
    setCanInsert(false);
    input.focus();
  }
  return <div className="wide4 quote-message">
    <label htmlFor="quote-message">{l('Votre demande (10 caractères minimum)','Your request (at least 10 characters)','طلبك (10 أحرف على الأقل)')}</label>
    <textarea id="quote-message" name="message" rows={5} minLength={10} maxLength={2000} required
      placeholder={l('Ex. Mon appartement à Malabata est vide. Je souhaite une visite en juin.','My flat in Malabata is empty. I’d like a visit in June.','مثلاً، شقتي في ملاباطا فارغة وأرغب في معاينة في يونيو.')}
      ref={field} onInput={e=>setCanInsert(available(e.currentTarget.value))}/>
    <button type="button" disabled={!canInsert} onClick={insert}>
      <MessageSquareText size={17}/>{l('Ajouter une question sur les frais','Add a question about fees','إضافة سؤال عن التكاليف')}
    </button>
  </div>;
}
