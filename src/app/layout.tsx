import { language } from '@/lib/i18n-server';
import { copy } from '@/lib/copy';
import '@fontsource-variable/manrope';
import '@fontsource-variable/newsreader/wght.css';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/noto-sans-arabic';
import './globals.css';
import './phase4.css';

export async function generateMetadata(){
  const l=copy(await language());
  return {title:'DARIYA — '+l('Votre maison au Maroc','Your home in Morocco','بيتك في المغرب'),
    description:l('Visites, entretien et suivi locatif à Tanger.','Inspections, maintenance and rental tracking in Tangier.','معاينات وصيانة ومتابعة الإيجارات في طنجة.')};
}
export default async function RootLayout({children}:{children:React.ReactNode}){
  const lang=await language();
  return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'}><body>{children}</body></html>
}
