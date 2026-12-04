CREATE TABLE IF NOT EXISTS usuarios (
 id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(120) NOT NULL,
 correo VARCHAR(190) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
 rol ENUM('cliente','recepcion','admin') NOT NULL DEFAULT 'cliente',
 tipo_cliente ENUM('general','estudiante','docente') NOT NULL DEFAULT 'general',
 validado BOOLEAN NOT NULL DEFAULT FALSE, fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS habitaciones (
 id_habitacion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL,
 descripcion TEXT NOT NULL, servicios JSON NOT NULL, capacidad INT NOT NULL,
 tarifa_hora DECIMAL(10,2) NOT NULL, foto_url TEXT NOT NULL,
 condicion ENUM('disponible','ocupada','limpieza','mantenimiento') NOT NULL DEFAULT 'disponible',
 activa BOOLEAN NOT NULL DEFAULT TRUE, CHECK(capacidad>0), CHECK(tarifa_hora>0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS promociones (
 id_promocion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL,
 tipo ENUM('estudiante','docente','grupo_docente_alumnos') NOT NULL, porcentaje DECIMAL(5,2) NOT NULL,
 requisitos TEXT NOT NULL, min_alumnos INT NOT NULL DEFAULT 1,
 vigencia_inicio DATETIME NOT NULL, vigencia_fin DATETIME NOT NULL, activa BOOLEAN NOT NULL DEFAULT TRUE,
 CHECK(porcentaje BETWEEN 0 AND 100), CHECK(vigencia_fin>vigencia_inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS reservaciones (
 id_reservacion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, id_cliente INT UNSIGNED NOT NULL,
 id_habitacion INT UNSIGNED NOT NULL, fecha_hora_entrada DATETIME NOT NULL, fecha_hora_salida DATETIME NOT NULL,
 numero_huespedes INT NOT NULL, alumnos_acompanantes JSON NOT NULL, alumnos_verificados BOOLEAN NOT NULL DEFAULT FALSE,
 id_promocion INT UNSIGNED NULL, importe_base DECIMAL(12,2) NOT NULL, descuento_aplicado DECIMAL(12,2) NOT NULL,
 total DECIMAL(12,2) NOT NULL, estado ENUM('pendiente','confirmada','en_curso','finalizada','cancelada') NOT NULL DEFAULT 'pendiente',
 fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(id_cliente) REFERENCES usuarios(id_usuario), FOREIGN KEY(id_habitacion) REFERENCES habitaciones(id_habitacion),
 FOREIGN KEY(id_promocion) REFERENCES promociones(id_promocion),
 INDEX idx_disponibilidad(id_habitacion,estado,fecha_hora_entrada,fecha_hora_salida), INDEX idx_cliente(id_cliente),
 CHECK(fecha_hora_salida>fecha_hora_entrada), CHECK(numero_huespedes>0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
