-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 28-10-2026 a las 00:35:07
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `properhouse2`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `appointments`
--

CREATE TABLE `appointments` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `client_name` varchar(100) DEFAULT NULL,
  `barber_id` int(11) NOT NULL,
  `service_id` int(11) DEFAULT NULL,
  `sede` enum('Villa Urquiza','Parque Chas') NOT NULL DEFAULT 'Villa Urquiza',
  `appointment_date` date NOT NULL,
  `appointment_time` time NOT NULL,
  `status` enum('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `appointments`
--

INSERT INTO `appointments` (`id`, `user_id`, `barber_id`, `service_id`, `sede`, `appointment_date`, `appointment_time`, `status`, `created_at`) VALUES
(1, 3, 1, 1, 'Villa Urquiza', '2026-10-29', '11:00:00', 'cancelled', '2026-10-22 19:08:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `barbers`
--

CREATE TABLE `barbers` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `username` varchar(100) DEFAULT NULL,
  `photo` varchar(255) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `lunch_break` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `barbers`
--

INSERT INTO `barbers` (`id`, `name`, `username`, `photo`, `active`, `lunch_break`) VALUES
(1, 'Demian Etcheverry', '@demianetcheverry', '/images/barberos/demian.PNG', 1, 0),
(2, 'Lionel Monteverde', '@liomonteverde', '/images/barberos/lionel.jpeg', 1, 0),
(3, 'Alex Lopez', '@alexlopez', '/images/barberos/alex.jpg', 1, 0),
(5, 'Gaspar', NULL, '/images/barberos/gaspar.jpeg', 1, 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `barber_schedules`
-- (en qué sede y de qué hora a qué hora trabaja cada barbero cada día; 0 = domingo ... 6 = sábado)
--

CREATE TABLE `barber_schedules` (
  `barber_id` int(11) NOT NULL,
  `day_of_week` tinyint(4) NOT NULL,
  `sede` enum('Villa Urquiza','Parque Chas') NOT NULL,
  `first_turn` time NOT NULL,
  `last_turn` time NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `barber_schedules` (`barber_id`, `day_of_week`, `sede`, `first_turn`, `last_turn`) VALUES
(1, 2, 'Parque Chas', '10:30:00', '19:30:00'),
(1, 3, 'Parque Chas', '10:30:00', '19:30:00'),
(1, 4, 'Parque Chas', '10:30:00', '19:30:00'),
(1, 5, 'Parque Chas', '10:30:00', '19:30:00'),
(1, 6, 'Parque Chas', '10:30:00', '19:30:00'),
(2, 2, 'Parque Chas', '10:00:00', '19:30:00'),
(2, 3, 'Parque Chas', '10:00:00', '19:30:00'),
(2, 4, 'Parque Chas', '10:00:00', '19:30:00'),
(2, 5, 'Parque Chas', '10:00:00', '19:30:00'),
(2, 6, 'Parque Chas', '10:00:00', '19:30:00'),
(3, 2, 'Parque Chas', '16:00:00', '19:30:00'),
(3, 3, 'Parque Chas', '16:00:00', '19:30:00'),
(3, 4, 'Parque Chas', '16:00:00', '19:30:00'),
(3, 5, 'Parque Chas', '16:00:00', '19:30:00'),
(3, 6, 'Parque Chas', '16:00:00', '19:30:00'),
(5, 2, 'Villa Urquiza', '10:00:00', '19:30:00'),
(5, 3, 'Villa Urquiza', '10:00:00', '19:30:00'),
(5, 4, 'Villa Urquiza', '10:00:00', '19:30:00'),
(5, 5, 'Villa Urquiza', '10:00:00', '19:30:00'),
(5, 6, 'Villa Urquiza', '10:00:00', '19:30:00');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `categories`
--

INSERT INTO `categories` (`id`, `name`) VALUES
(1, 'Barbería'),
(2, 'Barbas'),
(4, 'Cortes'),
(6, 'Comunidad');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `posts`
--

CREATE TABLE `posts` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `title` varchar(150) NOT NULL DEFAULT '',
  `image` longtext NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `category_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `posts`
--

INSERT INTO `posts` (`id`, `user_id`, `title`, `image`, `description`, `created_at`, `category_id`) VALUES
(1, 1, 'New Style Drop', '/images/comunidad/comunidad-home1.jpeg', 'Lo nuevo de la temporada, directo del sillón.', '2026-09-02 23:31:12', 1),
(2, 1, 'Classic Cut', '/images/comunidad/comunidad-home2.jpeg', 'El clásico de siempre, nunca pasa de moda.', '2026-09-02 23:31:12', 1),
(3, 1, 'Fresh Fade', '/images/comunidad/comunidad-home3.jpeg', 'Degradé recién salido del horno.', '2026-09-02 23:31:12', 1),
(4, 1, 'Studio Vibes', '/images/comunidad/comunidad-home4.jpg', 'Un día más en el estudio.', '2026-09-02 23:31:12', 1),
(5, 1, 'Premium Tools', '/images/comunidad/comunidad-home5.jpg', 'Las herramientas con las que trabajamos todos los días.', '2026-09-02 23:31:12', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `post_comments`
--

CREATE TABLE `post_comments` (
  `id` int(11) NOT NULL,
  `post_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `texto` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `post_comments`
--

INSERT INTO `post_comments` (`id`, `post_id`, `user_id`, `texto`, `created_at`) VALUES
(1, 1, 3, 'Muy buen corte!', '2026-10-10 20:34:57');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `post_saves`
--

CREATE TABLE `post_saves` (
  `user_id` int(11) NOT NULL,
  `post_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `post_shares`
--

CREATE TABLE `post_shares` (
  `id` int(11) NOT NULL,
  `post_id` int(11) NOT NULL,
  `shared_by_user_id` int(11) NOT NULL,
  `shared_with_user_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `post_shares`
--

INSERT INTO `post_shares` (`id`, `post_id`, `shared_by_user_id`, `shared_with_user_id`, `created_at`) VALUES
(1, 1, 1, 3, '2026-10-10 20:22:15');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `settings`
-- (una sola fila: días que abre la barbería, 0 = domingo ... 6 = sábado, y el horario de almuerzo)
--

CREATE TABLE `settings` (
  `id` int(11) NOT NULL,
  `open_days` varchar(20) NOT NULL,
  `lunch_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `lunch_start` time NOT NULL DEFAULT '13:00:00',
  `lunch_end` time NOT NULL DEFAULT '14:00:00'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `settings` (`id`, `open_days`, `lunch_enabled`, `lunch_start`, `lunch_end`) VALUES
(1, '2,3,4,5,6', 0, '13:00:00', '14:00:00');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `services`
--

CREATE TABLE `services` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `duration` int(11) NOT NULL,
  `image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `services`
--

INSERT INTO `services` (`id`, `name`, `description`, `price`, `duration`, `image`) VALUES
(1, 'Fade', 'Degradados y transiciones precisas.', 0.00, 30, NULL),
(2, 'Cortes clásicos', 'Estilos atemporales adaptados a cada cliente.', 0.00, 30, NULL),
(3, 'Cortes a tijera', 'Trabajo personalizado y atención al detalle.', 0.00, 30, NULL),
(4, 'Perfilado con navaja', 'Definición y terminaciones prolijas.', 0.00, 30, NULL),
(5, 'Cejas', 'Diseño y perfilado de cejas.', 0.00, 30, NULL),
(6, 'Afeitado tradicional', 'Navaja y shaver.', 0.00, 30, NULL),
(7, 'Asesoramiento personalizado', 'Te ayudamos a encontrar el corte y el estilo que mejor se adapten a tus facciones, tipo de cabello y preferencias, con seguimiento para mantener tu imagen.', 0.00, 30, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `username` varchar(100) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `avatar` longtext DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `role` enum('client','admin') DEFAULT 'client',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `username`, `password`, `avatar`, `bio`, `role`, `created_at`) VALUES
(1, 'Proper House Studio', 'studio@properhouse.com', '@properhousestudio', '$2b$10$yv3jov9ragwBCBbjAskir.6squkjw3hhjpMV8YT2mS928wPM/EEYi', NULL, NULL, 'admin', '2026-09-02 23:31:11'),
(2, 'Demian Etcheverry', 'demian.etcheverry@hotmail.com', '@demianetcheverry', '$2b$12$pv0GFGc/eJWFdsmQw2MdHOMQP9V5jbpoWAssAZtH5QkV3dqHBpvou', NULL, NULL, 'client', '2026-09-02 23:31:11'),
(3, 'Usuario Prueba', 'prueba@test.com', '@usuarioprueba', '$2b$10$Xcc3KaoOMH0H.MSbIMcA4.DKXutdeYtcHaImQFxrG8T9OBX7lNdTm', NULL, NULL, 'client', '2026-10-09 18:58:41');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `barber_id` (`barber_id`),
  ADD KEY `service_id` (`service_id`);

--
-- Indices de la tabla `barbers`
--
ALTER TABLE `barbers`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `posts`
--
ALTER TABLE `posts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `fk_posts_category` (`category_id`);

--
-- Indices de la tabla `post_comments`
--
ALTER TABLE `post_comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `post_id` (`post_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `post_saves`
--
ALTER TABLE `post_saves`
  ADD PRIMARY KEY (`user_id`,`post_id`),
  ADD KEY `post_id` (`post_id`);

--
-- Indices de la tabla `post_shares`
--
ALTER TABLE `post_shares`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `post_id` (`post_id`,`shared_with_user_id`),
  ADD KEY `shared_by_user_id` (`shared_by_user_id`),
  ADD KEY `shared_with_user_id` (`shared_with_user_id`);

--
-- Indices de la tabla `services`
--
ALTER TABLE `services`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `appointments`
--
ALTER TABLE `appointments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `barbers`
--
ALTER TABLE `barbers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `posts`
--
ALTER TABLE `posts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de la tabla `post_comments`
--
ALTER TABLE `post_comments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `post_shares`
--
ALTER TABLE `post_shares`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `services`
--
ALTER TABLE `services`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de la tabla `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Indices de la tabla `barber_schedules`
--
ALTER TABLE `barber_schedules`
  ADD PRIMARY KEY (`barber_id`, `day_of_week`);

--
-- Indices de la tabla `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`);

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `barber_schedules`
--
ALTER TABLE `barber_schedules`
  ADD CONSTRAINT `barber_schedules_ibfk_1` FOREIGN KEY (`barber_id`) REFERENCES `barbers` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`barber_id`) REFERENCES `barbers` (`id`),
  ADD CONSTRAINT `appointments_ibfk_3` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`);

--
-- Filtros para la tabla `posts`
--
ALTER TABLE `posts`
  ADD CONSTRAINT `fk_posts_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
  ADD CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `post_comments`
--
ALTER TABLE `post_comments`
  ADD CONSTRAINT `post_comments_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `post_comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `post_saves`
--
ALTER TABLE `post_saves`
  ADD CONSTRAINT `post_saves_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `post_saves_ibfk_2` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `post_shares`
--
ALTER TABLE `post_shares`
  ADD CONSTRAINT `post_shares_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `post_shares_ibfk_2` FOREIGN KEY (`shared_by_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `post_shares_ibfk_3` FOREIGN KEY (`shared_with_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
