import type { ReactNode } from 'react';
import type { ResourceState } from '../api/useApiResource.js';

type Props<T> = {
  title: string;
  description: string;
  resource: ResourceState<T>;
  isEmpty: (data: T) => boolean;
  emptyMessage: string;
  errorMessage: string;
  children: (data: T) => ReactNode;
};

export function ResourceView<T>({ title, description, resource, isEmpty, emptyMessage, errorMessage, children }: Props<T>) {
  let body: ReactNode;
  if (resource.status === 'loading') {
    body = <p role="status">Loading…</p>;
  } else if (resource.status === 'error') {
    body = <p role="alert" className="alert alert-danger">{errorMessage}</p>;
  } else if (isEmpty(resource.data)) {
    body = <p className="text-muted">{emptyMessage}</p>;
  } else {
    body = children(resource.data);
  }

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {body}
      </div>
    </section>
  );
}
