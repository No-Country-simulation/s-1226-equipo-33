import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { cn } from '../../utils/helpers';

interface EmptyStateProps {
  icon?: 'history' | 'search' | 'file-text' | 'upload' | 'bar-chart-2' | 'zap' | 'calculator';
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  };
  className?: string;
}

export function EmptyState({ icon = 'search', title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('text-center py-12 px-4', className)}>
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 text-gray-400 mb-4">
        <Icon name={icon} className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 mb-6 max-w-sm mx-auto">{description}</p>
      {action && (
        <Button variant={action.variant || 'primary'} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({ title = 'Ha ocurrido un error', message, onRetry, retryLabel = 'Reintentar', className }: ErrorStateProps) {
  return (
    <div className={cn('text-center py-12 px-4', className)}>
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-danger-50 text-danger-500 mb-4">
        <Icon name="alert-circle" className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 mb-6 max-w-sm mx-auto">{message}</p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry}>
          <Icon name="refresh-cw" className="w-4 h-4" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

interface FieldErrorProps {
  message: string;
}

export function FieldError({ message }: FieldErrorProps) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-danger-600" role="alert">
      <Icon name="alert-circle" className="w-4 h-4 flex-shrink-0" />
      {message}
    </p>
  );
}