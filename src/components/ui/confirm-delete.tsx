/**
 * VENDY360-DOC — Diálogo de confirmação de exclusão
 * Arquivo: src/components/ui/confirm-delete.tsx
 *
 * Wrapper padronizado do AlertDialog do shadcn para toda ação destrutiva.
 * Uso: envolva o botão gatilho como `asChild` e passe `onConfirm`.
 *
 *   <ConfirmDelete
 *     item="campanha"
 *     description="A campanha e seu histórico serão removidos."
 *     onConfirm={() => mutation.mutate(id)}
 *   >
 *     <Button variant="ghost" size="icon"><Trash /></Button>
 *   </ConfirmDelete>
 */

import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ConfirmDeleteProps {
  /** Nome do item que será removido — vira "Excluir {item}?". */
  item: string;
  /** Texto secundário. Default reforça que a ação é irreversível. */
  description?: string;
  /** Rótulo do botão destrutivo. Default "Excluir". */
  confirmLabel?: string;
  /** Callback executado quando o usuário confirma. */
  onConfirm: () => void | Promise<void>;
  /** Elemento gatilho (será renderizado como asChild). */
  children: ReactNode;
  /** Desabilita gatilho e ação (ex.: enquanto pending). */
  disabled?: boolean;
}

export function ConfirmDelete({
  item,
  description,
  confirmLabel = "Excluir",
  onConfirm,
  children,
  disabled,
}: ConfirmDeleteProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild disabled={disabled}>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {item}?</AlertDialogTitle>
          <AlertDialogDescription>
            {description ?? "Esta ação não pode ser desfeita."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void onConfirm()}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
