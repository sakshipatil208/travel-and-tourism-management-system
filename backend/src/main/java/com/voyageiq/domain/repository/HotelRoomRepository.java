package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.HotelRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HotelRoomRepository extends JpaRepository<HotelRoom, Long> {
    List<HotelRoom> findByHotelIdOrderByRoomNumberAsc(Long hotelId);
}
