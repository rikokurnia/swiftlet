import type {AppProps} from 'next/app'
import '@fontsource-variable/mona-sans/latin.css'
import '../styles/base.css'
import '../styles/welcome.css'
import '../styles/wallet.css'
import '../styles/dock.css'
import '../styles/chat.css'

export default function Swiftlet({Component,pageProps}:AppProps){
  return <Component {...pageProps}/>
}
