import { render } from 'solid-js/web'
import { startClientRefreshPolling } from './clientRefresh'
import App from './App'

startClientRefreshPolling()

render(() => <App />, document.getElementById('root')!)
