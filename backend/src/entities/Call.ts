import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

export type CallStatus = 'initiated' | 'ringing' | 'answered' | 'ended' | 'missed' | 'rejected';
export type CallType = 'video' | 'audio';

@Entity('calls')
export class Call {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  callerId!: string;

  @Column({ type: 'uuid' })
  receiverId!: string;

  @Column({ unique: true })
  roomId!: string;

  @Column({
    type: 'enum',
    enum: ['initiated', 'ringing', 'answered', 'ended', 'missed', 'rejected'],
    default: 'initiated'
  })
  status!: CallStatus;

  @Column({
    type: 'enum',
    enum: ['video', 'audio'],
    default: 'video'
  })
  type!: CallType;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  endedAt?: Date;

  @Column({ type: 'int', nullable: true })
  duration?: number; // in seconds

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'callerId' })
  caller!: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'receiverId' })
  receiver!: User;
}
