package com.example.bank.jpa.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@DiscriminatorValue("CURRENT")
public class CurrentAccountEntity extends AccountEntity {

    @Column(
            name = "overdraft_limit",
            precision = 15,
            scale = 2
    )
    private BigDecimal overdraftLimit;

    public CurrentAccountEntity() {
    }

    public BigDecimal getOverdraftLimit() {
        return overdraftLimit;
    }

    public void setOverdraftLimit(BigDecimal overdraftLimit) {
        this.overdraftLimit = overdraftLimit;
    }
}