// Seeds PostgreSQL with sample solar plants, assets, logs, alerts, and default users
import bcrypt from 'bcrypt';
import pool from './db.js';

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

const plants = [
  ['Sunshine Ridge Array', 'Phoenix, AZ', 50.0, 'Operational', 'PLT-001', '2022-04-15', 33.448376, -112.074036, 41.2],
  ['Mojave Basin Solar', 'Barstow, CA', 85.5, 'Operational', 'PLT-002', '2021-08-20', 34.895817, -117.017281, 69.8],
  ['Red Rock Station', 'Sedona, AZ', 30.0, 'Maintenance', 'PLT-003', '2020-11-03', 34.869740, -111.760986, 12.4],
  ['Pecos Valley Park', 'Fort Stockton, TX', 120.0, 'Operational', 'PLT-004', '2023-02-11', 30.894041, -102.879326, 98.5],
  ['Silverton Peak Farm', 'Silverton, CO', 22.0, 'Offline', 'PLT-005', '2019-06-28', 37.811943, -107.664505, 0],
  ['Oasis Flats Grid', 'Las Cruces, NM', 65.0, 'Operational', 'PLT-006', '2022-09-12', 32.319940, -106.763657, 54.1],
  ['Canyon View Array', 'St. George, UT', 40.0, 'Under Construction', 'PLT-007', null, 37.096527, -113.568413, 0],
  ['Sierra Vista Field', 'Sierra Vista, AZ', 55.0, 'Operational', 'PLT-008', '2021-03-19', 31.545500, -110.277286, 44.7],
  ['El Dorado Solar Hub', 'Boulder City, NV', 95.0, 'Maintenance', 'PLT-009', '2020-05-07', 35.978592, -114.832481, 38.0],
  ['Highland Mesa Plant', 'Flagstaff, AZ', 35.0, 'Under Construction', 'PLT-010', null, 35.198284, -111.651299, 0],
];

// 12 assets for Sunshine Ridge Array across all required types and statuses
const sunshineAssets = [
  ['Panel Row A1', 'Solar Panel', 'Operational', 'SR-PNL-001', 'Sector A', '2022-04-10'],
  ['Panel Row A2', 'Solar Panel', 'Operational', 'SR-PNL-002', 'Sector A', '2022-04-10'],
  ['Panel Row B1', 'Solar Panel', 'Under Maintenance', 'SR-PNL-003', 'Sector B', '2022-04-12'],
  ['Panel Row B2', 'Solar Panel', 'Operational', 'SR-PNL-004', 'Sector B', '2022-04-12'],
  ['String Inverter 1', 'Inverter', 'Operational', 'SR-INV-001', 'Inverter Pad 1', '2022-04-13'],
  ['String Inverter 2', 'Inverter', 'Faulty', 'SR-INV-002', 'Inverter Pad 2', '2022-04-13'],
  ['Central Inverter 3', 'Inverter', 'Operational', 'SR-INV-003', 'Inverter Pad 3', '2022-04-14'],
  ['Battery Bank North', 'Battery System', 'Operational', 'SR-BAT-001', 'Storage Yard', '2022-05-01'],
  ['Battery Bank South', 'Battery System', 'Under Maintenance', 'SR-BAT-002', 'Storage Yard', '2022-05-01'],
  ['Weather & Telemetry Unit', 'Monitoring Unit', 'Operational', 'SR-MON-001', 'Control Shack', '2022-04-15'],
  ['Substation Step-Up T1', 'Transformer', 'Operational', 'SR-TRF-001', 'East Substation', '2022-04-08'],
  ['Substation Step-Up T2', 'Transformer', 'Faulty', 'SR-TRF-002', 'East Substation', '2022-04-08'],
];

let client;

try {
  client = await pool.connect();
  const existing = await client.query('SELECT COUNT(*) FROM plants');
  if (Number(existing.rows[0].count) > 0) {
    console.log('Database already has data, skipping seed.');
  } else {
    await client.query('BEGIN');

    const plantRows = [];
    for (const p of plants) {
      const res = await client.query(
        `INSERT INTO plants
          (name, location, capacity_mw, status, plant_code, commissioned_on, latitude, longitude, current_output_mw)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, name, capacity_mw, status`,
        p
      );
      plantRows.push(res.rows[0]);
    }

    const sunshinePlant = plantRows.find((p) => p.name === 'Sunshine Ridge Array');
    const redRockPlant = plantRows.find((p) => p.name === 'Red Rock Station');
    const silvertonPlant = plantRows.find((p) => p.name === 'Silverton Peak Farm');

    const assetRows = [];
    for (const a of sunshineAssets) {
      const res = await client.query(
        `INSERT INTO assets
          (plant_id, name, type, status, serial_no, location, installed_on, last_activity, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $8)
         RETURNING id, name, status`,
        [sunshinePlant.id, ...a, null]
      );
      assetRows.push(res.rows[0]);
    }

    // 30 days of performance logs per plant
    for (const plant of plantRows) {
      const capacity = Number(plant.capacity_mw);
      for (let day = 29; day >= 0; day--) {
        let factor = 0;
        let efficiency = 0;

        if (plant.status === 'Operational') {
          factor = 4.2 + ((plant.id + day) % 10) * 0.12;
          efficiency = 86 + ((plant.id + day) % 9);
        } else if (plant.status === 'Maintenance') {
          factor = 1.8 + ((plant.id + day) % 5) * 0.15;
          efficiency = 58 + ((plant.id + day) % 10);
        }

        const energyKwh = Number((capacity * 1000 * factor).toFixed(2));
        await client.query(
          `INSERT INTO performance_logs (plant_id, log_date, energy_kwh, efficiency_pct)
           VALUES ($1, $2, $3, $4)`,
          [plant.id, daysAgo(day), energyKwh, efficiency]
        );
      }
    }

    const faultyInverter = assetRows.find((a) => a.name === 'String Inverter 2');
    const maintPanel = assetRows.find((a) => a.name === 'Panel Row B1');
    const faultyTransformer = assetRows.find((a) => a.name === 'Substation Step-Up T2');

    await client.query(
      `INSERT INTO maintenance_logs (plant_id, asset_id, description, performed_on, status)
       VALUES
         ($1, $2, 'Cleaned dust buildup and inspected wiring harness', $3, 'Completed'),
         ($1, $4, 'Scheduled IGBT module replacement on inverter', $5, 'In Progress'),
         ($6, NULL, 'Quarterly switchgear inspection', $7, 'Scheduled')`,
      [
        sunshinePlant.id,
        maintPanel.id,
        daysAgo(5),
        faultyInverter.id,
        daysAgo(1),
        redRockPlant.id,
        daysAgo(2),
      ]
    );

    await client.query(
      `INSERT INTO alerts (plant_id, asset_id, message, severity, resolved)
       VALUES
         ($1, $2, 'DC input voltage drop detected on String Inverter 2', 'high', false),
         ($1, $3, 'Oil temperature above threshold on Step-Up T2', 'critical', false),
         ($4, NULL, 'Plant telemetry offline for more than 24 hours', 'critical', false),
         ($5, NULL, 'Scheduled maintenance window active', 'low', true)`,
      [
        sunshinePlant.id,
        faultyInverter.id,
        faultyTransformer.id,
        silvertonPlant.id,
        redRockPlant.id,
      ]
    );

    await client.query('COMMIT');
    console.log('Seeded 10 plants, 12 assets, 300 performance logs, maintenance logs, and alerts.');
  }

  // Backfill default local images on seeded assets when image_url is missing
  await client.query(
    `UPDATE assets
     SET image_url = CASE type
       WHEN 'Solar Panel' THEN '/images/assets/solar-panel.jpg'
       WHEN 'Inverter' THEN '/images/assets/inverter.jpg'
       WHEN 'Battery System' THEN '/images/assets/battery.jpg'
       WHEN 'Monitoring Unit' THEN '/images/assets/monitoring.jpg'
       WHEN 'Transformer' THEN '/images/assets/transformer.jpg'
     END
     WHERE image_url IS NULL`
  );

  // Always ensure the admin and viewer accounts exist with bcrypt password hashes
  const defaultUsers = [
    ['Admin User', 'admin@aeternus.com', await bcrypt.hash('admin123', 10), 'admin'],
    ['Viewer User', 'viewer@aeternus.com', await bcrypt.hash('viewer123', 10), 'viewer'],
  ];

  for (const user of defaultUsers) {
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
      user
    );
  }
  console.log('Seeded users: admin@aeternus.com and viewer@aeternus.com.');
} catch (err) {
  if (client) await client.query('ROLLBACK').catch(() => {});
  console.error('Seed failed:', err.code || err.message);
  process.exitCode = 1;
} finally {
  if (client) client.release();
  await pool.end();
}
