import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface ProcessStepProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  index: ReactNode;
  title: ReactNode;
  summary?: ReactNode;
  /** The deliverable — rendered as "Output — …". */
  output?: ReactNode;
  outputLabel?: ReactNode;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** One step of a transfer/process sequence — `01 Listen … Output: workflow map`. */
export const ProcessStep = forwardRef<HTMLDivElement, ProcessStepProps>(function ProcessStep({
  index,
  title,
  summary,
  output,
  outputLabel = 'Output',
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <div ref={ref} className={cn('dhk-processstep', className)} {...rest}>
      <span className="dhk-processstep__index">{index}</span>
      <div>
        <Heading className="dhk-processstep__title">{title}</Heading>
        {summary != null && <p className="dhk-processstep__summary">{summary}</p>}
        {output != null && (
          <div className="dhk-processstep__output">
            {outputLabel} — <b>{output}</b>
          </div>
        )}
      </div>
    </div>
  );
});
