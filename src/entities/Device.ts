import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('devices')
export class Device {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 50, unique: true })
  assetCode!: string;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 20, default: 'available' })
  availability!: string;
}
