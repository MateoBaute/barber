-- ============================================================
-- FC Barber: esquema de BBDD según los endpoints de admin/turnos
-- Compatible con MySQL 8 (Aiven) y MariaDB 10.4 (XAMPP)
-- ============================================================

SET NAMES utf8mb4;

-- ------------------------------------------------------------
-- usuarios: clientes y admins (login, registro, perfil)
-- ------------------------------------------------------------
CREATE TABLE usuarios (
  id INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  telefono VARCHAR(30) DEFAULT NULL,
  contrasena_hash VARCHAR(255) NOT NULL,
  rol ENUM('cliente','admin') NOT NULL DEFAULT 'cliente',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_correo (correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ------------------------------------------------------------
-- barberos: preparada para el futuro (ningún endpoint la usa todavía)
-- ------------------------------------------------------------
CREATE TABLE barberos (
  id INT NOT NULL AUTO_INCREMENT,
  usuario_id INT DEFAULT NULL,
  nombre VARCHAR(100) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_barberos_usuario (usuario_id),
  CONSTRAINT fk_barberos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ------------------------------------------------------------
-- turnos: reservas (ingresarTurno, webhook de MercadoPago, panel admin)
-- ------------------------------------------------------------
CREATE TABLE turnos (
  id INT NOT NULL AUTO_INCREMENT,
  usuario_id INT DEFAULT NULL,
  barbero_id INT DEFAULT NULL,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  fecha DATE NOT NULL,
  horario VARCHAR(10) NOT NULL,
  servicio VARCHAR(100) DEFAULT NULL,
  precio DECIMAL(10,2) DEFAULT NULL,
  payment_id VARCHAR(100) DEFAULT NULL,
  estado_pago ENUM('pendiente','pagado') NOT NULL DEFAULT 'pendiente',
  estado ENUM('pendiente','completado','cancelado') NOT NULL DEFAULT 'pendiente',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- vale 1 mientras el turno está activo y NULL si está cancelado.
  -- Así un turno cancelado libera su horario sin tener que borrarse.
  slot_activo TINYINT GENERATED ALWAYS AS (IF(estado = 'cancelado', NULL, 1)) VIRTUAL,

  PRIMARY KEY (id),
  UNIQUE KEY uq_slot (fecha, horario, slot_activo),
  UNIQUE KEY uq_payment_id (payment_id),
  KEY idx_turnos_usuario (usuario_id),
  KEY idx_turnos_barbero (barbero_id),
  KEY idx_turnos_fecha (fecha),
  KEY idx_turnos_estado (estado),
  CONSTRAINT fk_turnos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL,
  CONSTRAINT fk_turnos_barbero
    FOREIGN KEY (barbero_id) REFERENCES barberos (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;