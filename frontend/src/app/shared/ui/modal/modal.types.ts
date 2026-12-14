export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AppModalProps {
  isOpen: boolean;
  title: string;
  size?: ModalSize;
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
}
