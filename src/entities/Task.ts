import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 140 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'varchar', length: 20, default: 'Medium' })
  priority!: 'High' | 'Medium' | 'Low';

  @Column({ type: 'varchar', length: 20, default: 'Pending' })
  status!: 'Pending' | 'Done';

  @Column({ type: 'boolean', default: false })
  isDisabled!: boolean;

  @Column({ type: 'varchar', length: 20, nullable: true })
  dueDate?: string | null;

  @Column({ type: 'int', nullable: true })
  assigneeId?: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigneeId' })
  assignee?: User | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}