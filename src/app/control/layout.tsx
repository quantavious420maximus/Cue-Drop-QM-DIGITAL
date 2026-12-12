import { ConsoleShell } from '../../components/shell/console-shell'

export default function ControlLayout({ children }: LayoutProps<'/control'>) {
  return <ConsoleShell zone="control">{children}</ConsoleShell>
}
