import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isNative } from './platform'
import type { Progress } from './types'

const fileName = () => `progression-securityplus-${new Date().toISOString().slice(0, 10)}.json`

export async function exportProgressFile(progress: Progress): Promise<string | null> {
  const api = (window as any).sp801
  if (api?.exportProgress) {
    const res = await api.exportProgress(progress)
    return res?.ok ? res.path ?? 'ok' : null
  }

  const name = fileName()
  const json = JSON.stringify(progress, null, 2)

  if (isNative) {
    try {
      await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 })
      const uri = await Filesystem.getUri({ path: name, directory: Directory.Cache })
      await Share.share({ title: 'Progression Security+', text: 'Sauvegarde de progression', url: uri.uri, dialogTitle: 'Exporter la progression' })
      return name
    } catch {
      return null
    }
  }

  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
  return name
}

export async function importProgressFile(): Promise<Progress | null> {
  const api = (window as any).sp801
  if (api?.importProgress) {
    const res = await api.importProgress()
    return res?.ok ? (res.data as Progress) : null
  }
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return resolve(null)
      try {
        resolve(JSON.parse(await file.text()) as Progress)
      } catch {
        resolve(null)
      }
    }
    input.click()
  })
}
