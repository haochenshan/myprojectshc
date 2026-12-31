import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('borrow_requests')
export class BorrowRequest {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 50 })
  deviceId!: string;

  @Column('varchar', { length: 50 })
  studentId!: string;

  @Column('integer')
  loanDays!: number;

  @Column('varchar', { length: 20, default: '待审' })
  status!: string;

  @Column('text', { nullable: true })
  rejectReason!: string | null;

  @Column('text', { nullable: true })
  cancelReason!: string | null;

  @Column('datetime', { nullable: true })
  cancelledAt!: Date | null;

  @Column('varchar', { length: 50, nullable: true })
  cancelledBy!: string | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;

  @Column('date', { nullable: true })
  borrowedAt!: string | null;

  @Column('date', { nullable: true })
  dueDate!: string | null;
}
