-- Ejecutar mediante npm run db:init para generar hashes bcrypt de usuarios demo.
INSERT INTO habitaciones (nombre,descripcion,servicios,capacidad,tarifa_hora,foto_url) VALUES
('Suite Aurora','Descansa en un espacio cálido con cama king size.',JSON_ARRAY('Wi-Fi','Aire acondicionado','TV'),2,180,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Suite Luna','Privacidad y comodidad con tina de hidromasaje.',JSON_ARRAY('Jacuzzi','Wi-Fi','TV'),2,250,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900'),
('Habitación Nube','Un refugio tranquilo para una estancia cómoda.',JSON_ARRAY('Wi-Fi','TV'),2,120,'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900'),
('Suite Terracota','Detalles cálidos y un espacio amplio.',JSON_ARRAY('Cama king','Wi-Fi','Aire acondicionado'),3,210,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Habitación Jardín','Comodidad para compartir con tu grupo.',JSON_ARRAY('Dos camas','Wi-Fi','TV'),4,230,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900'),
('Suite Cosmos','Una estancia especial con todo lo que necesitas.',JSON_ARRAY('Jacuzzi','Cama king','Wi-Fi'),2,300,'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900'),
('Habitación Brisa','Espacio luminoso para grupos pequeños.',JSON_ARRAY('Tres camas','Wi-Fi'),6,280,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Suite Horizonte','Nuestra suite más amplia para una estancia en grupo.',JSON_ARRAY('Cuatro camas','Wi-Fi','TV'),8,350,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900');
INSERT INTO promociones(nombre,tipo,porcentaje,requisitos,min_alumnos,vigencia_inicio,vigencia_fin) VALUES
('Estudiantes','estudiante',10,'Credencial vigente verificada por recepción.',1,'2025-01-01','2035-12-31'),
('Docentes','docente',15,'Credencial docente vigente verificada por recepción.',1,'2025-01-01','2035-12-31'),
('Docente y alumnos','grupo_docente_alumnos',25,'Docente validado y al menos un alumno acompañante verificado por recepción.',1,'2025-01-01','2035-12-31');
