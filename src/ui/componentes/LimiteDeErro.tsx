/**
 * Rede de segurança da interface: se uma tela lançar erro ao desenhar, o React desmonta a
 * árvore inteira e a pessoa fica olhando para uma página em branco. Aqui o erro vira uma tela
 * com explicação e um caminho de volta. Os dados salvos não são tocados.
 *
 * Classe porque limite de erro ainda não existe como hook no React.
 */
import { Component, type ReactNode } from 'react'
import Botao from './Botao'
import { limparTodosOsRascunhosLocais } from '../paginas/MeusDados/rascunhoLocal'
import { navegarPara } from '../navegacao'

interface Props {
  children: ReactNode
}

interface Estado {
  quebrou: boolean
}

export default class LimiteDeErro extends Component<Props, Estado> {
  state: Estado = { quebrou: false }

  static getDerivedStateFromError(): Estado {
    return { quebrou: true }
  }

  voltarParaOInicio = (): void => {
    // Um rascunho de formulário estragado faria a mesma tela cair de novo.
    limparTodosOsRascunhosLocais()
    navegarPara('home')
    this.setState({ quebrou: false })
  }

  render(): ReactNode {
    if (!this.state.quebrou) return this.props.children

    return (
      <main className="mx-auto flex min-h-dvh max-w-[720px] flex-col justify-center gap-4 p-4">
        <h1 className="text-2xl font-semibold">Esta tela teve um problema</h1>
        <p role="alert" className="text-md">
          Seus dados salvos continuam aqui. Volte para o início e tente de novo.
        </p>
        <p className="text-text-muted text-base">
          Se acontecer outra vez, guarde uma cópia de segurança e avise quem cuida do site para
          você.
        </p>
        <div>
          <Botao onClick={this.voltarParaOInicio}>Voltar para o início</Botao>
        </div>
      </main>
    )
  }
}
