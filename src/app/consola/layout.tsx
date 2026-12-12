import { ConsoleShell } from '../../components/shell/console-shell'

export default function ConsolaLayout({ children }: LayoutProps<'/consola'>) {
  return <ConsoleShell zone="consola" padded>{children}</ConsoleShell>
}
