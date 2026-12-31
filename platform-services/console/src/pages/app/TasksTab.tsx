import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty } from '@/components/ui';
import { useCan } from '@/lib/me';
import { cn } from '@/lib/cn';
import { ago, absolute } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import { AssigneeChip, PriorityIcon, StatusLozenge, TaskLink, TypeIcon } from '../tasks/parts';
import { READ } from '../tasks/task';
import type { AppData } from '../AppPage';
import type { TasksTabQuery } from './__generated__/TasksTabQuery.graphql';

export function TasksTab({ app }: { app: AppData }) {
  const allowed = useCan(READ);

  if (!allowed) {
    return (
      <Card>
        <Empty>Reading tasks needs the {READ} scope.</Empty>
      </Card>
    );
  }

  return <Tasks name={app.name} />;
}

function Tasks({ name }: { name: string }) {
  const [closed, setClosed] = useState(false);
  const data = useLazyLoadQuery<TasksTabQuery>(
    graphql`
      query TasksTabQuery($name: String!, $includeClosed: Boolean!) {
        fluxApp(name: $name) {
          tasks(includeClosed: $includeClosed) {
            id
            ref
            type
            title
            status
            priority
            updatedAt
            assignees {
              kind
              name
            }
          }
        }
      }
    `,
    { name, includeClosed: closed },
    { fetchPolicy: 'store-and-network' },
  );

  const tasks = data.fluxApp?.tasks ?? [];

  return (
    <Card
      title="Tasks"
      actions={
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={closed} onChange={(e) => setClosed(e.target.checked)} />
          Include done and cancelled
        </label>
      }
    >
      {tasks.length === 0 ? (
        <Empty>No {closed ? '' : 'open '}tasks name this application.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Task</Th>
              <Th>Status</Th>
              <Th>Assignees</Th>
              <Th>Updated</Th>
            </>
          }
        >
          {tasks.map((task) => (
            <tr key={task.id}>
              <Td>
                <TaskLink
                  to={`/tasks/${task.ref}`}
                  className="inline-flex min-w-0 items-center gap-1.5 hover:underline"
                >
                  <TypeIcon type={task.type} />
                  <PriorityIcon priority={task.priority} />
                  <span
                    className={cn(
                      'font-mono text-xs text-muted',
                      task.status === 'DONE' && 'line-through',
                    )}
                  >
                    {task.ref}
                  </span>
                  <span className="truncate font-medium text-fg">{task.title}</span>
                </TaskLink>
              </Td>
              <Td>
                <StatusLozenge status={task.status} type={task.type} />
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {task.assignees.map((a) => (
                    <AssigneeChip key={`${a.kind}:${a.name}`} kind={a.kind} name={a.name} />
                  ))}
                </div>
              </Td>
              <Td className="text-xs whitespace-nowrap text-muted">
                <span title={absolute(task.updatedAt)}>{ago(task.updatedAt)}</span>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
