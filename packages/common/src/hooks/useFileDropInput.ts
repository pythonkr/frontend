import { enqueueSnackbar, type VariantType } from 'notistack'
import { type BaseSyntheticEvent, type ChangeEvent, type DragEvent, useCallback, useEffect, useRef, useState } from 'react'

export const ignoreEvent = (e: BaseSyntheticEvent | Event) => {
  e.preventDefault()
  e.stopPropagation()
}

const notify = (message: string, variant: VariantType) =>
  enqueueSnackbar(message, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

export type FileDropMessages = {
  fileNotSelected: string
  fileIsEmpty: string
  fileNotAccepted: string
  fileNotInClipboard: string
  acceptedFileNotInClipboard: string
  fileReadError: string
  fileInputNotFound: string
  fileSelected: (fileName: string) => string
}

type UseFileDropInputOptions = {
  isAcceptable: (file: File) => boolean
  messages: FileDropMessages
  onFileChange?: (file: File) => void
}

/** 파일 선택 버튼·드래그 앤 드롭·클립보드 붙여넣기로 숨은 file input에 파일 하나를 담는다. */
export const useFileDropInput = ({ isAcceptable, messages, onFileChange }: UseFileDropInputOptions) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragBoxRef = useRef<HTMLDivElement>(null)
  const [isHovering, setIsHovering] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const resetFileSelect = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.files = null
    }
    setSelectedFile(null)
  }, [])

  const handleFile = useCallback(
    (file: File) => {
      if (!file || file.size === 0) {
        notify(messages.fileIsEmpty, 'error')
        return
      } else if (!isAcceptable(file)) {
        notify(messages.fileNotAccepted, 'error')
        return
      }

      const fileReader = new FileReader()
      fileReader.onload = (event) => {
        if (fileInputRef.current && event.target?.result) {
          notify(messages.fileSelected(file.name), 'info')

          const list = new DataTransfer()
          list.items.add(file)
          fileInputRef.current.files = list.files
          setSelectedFile(file)
          onFileChange?.(file)
        } else {
          notify(messages.fileReadError, 'error')
          console.error('파일 읽기 오류:', event)
        }
      }
      fileReader.onerror = (error) => {
        notify(`${messages.fileReadError}: ${fileReader.error?.message ?? ''}`, 'error')
        console.error('파일 읽기 중 오류 발생:', error)
      }
      fileReader.readAsDataURL(file)
    },
    [isAcceptable, messages, onFileChange]
  )

  const onFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    ignoreEvent(e)
    setIsHovering(false)

    const file = e.target.files?.[0]
    if (!file) {
      notify(messages.fileNotSelected, 'error')
      resetFileSelect()
      return
    }
    if (file.size === 0 || !isAcceptable(file)) {
      notify(file.size === 0 ? messages.fileIsEmpty : messages.fileNotAccepted, 'error')
      resetFileSelect()
      return
    }

    handleFile(file)
  }

  const openFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.click()
    else notify(messages.fileInputNotFound, 'error')
  }

  const onDragEnter = (e: DragEvent<HTMLDivElement>) => {
    ignoreEvent(e)
    setIsHovering(true)
  }

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    // 자식 요소로 들어갈 때도 발생하므로 포인터 위치로 실제로 상자를 벗어났는지 확인한다(Safari는 relatedTarget 미지원).
    ignoreEvent(e)
    if (!dragBoxRef.current) return

    const x = e.clientX
    const y = e.clientY
    if (!dragBoxRef.current.contains(document.elementFromPoint(x, y)) || (x === 0 && y === 0)) setIsHovering(false)
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    ignoreEvent(e)
    setIsHovering(false)

    const file = e.dataTransfer.files?.[0]
    if (!file) {
      notify(messages.fileNotSelected, 'error')
      return
    }

    handleFile(file)
  }

  const onClipboardPaste = useCallback(
    (event: DocumentEventMap['paste']) => {
      ignoreEvent(event)
      setIsHovering(false)

      const items = event.clipboardData?.items
      if (!items || items.length === 0) {
        notify(messages.fileNotInClipboard, 'error')
        return
      }

      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile()
          if (!file || !file.size || !isAcceptable(file)) continue

          handleFile(file)
          return
        }
      }
      notify(messages.acceptedFileNotInClipboard, 'error')
    },
    [handleFile, isAcceptable, messages]
  )

  useEffect(() => {
    document.addEventListener('paste', onClipboardPaste)
    return () => document.removeEventListener('paste', onClipboardPaste)
  }, [onClipboardPaste])

  return {
    selectedFile,
    isHovering,
    openFilePicker,
    resetFileSelect,
    inputProps: { inputRef: fileInputRef, onChange: onFileSelect },
    dragBoxProps: { ref: dragBoxRef, onDragOver: ignoreEvent, onDragEnter, onDragLeave, onDrop },
  }
}
